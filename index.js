const express = require("express");
const cors = require("cors");
const app = express();
const port = process.env.PORT || 3000;
require("dotenv").config();
const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY);

// Middleware
app.use(express.json());
app.use(cors());

const admin = require("firebase-admin");

const decoded = Buffer.from(process.env.FB_SERVICE_KEY, "base64").toString(
  "utf8"
);
const serviceAccount = JSON.parse(decoded);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const verifyFBToken = async (req, res, next) => {
  console.log("header auth", req.headers.authorization);
  const token = req.headers.authorization;
  if (!token) {
    return res.status(401).send({ message: "Unauthorized access" });
  }

  try {
    const idToken = token.split(" ")[1];
    const decoded = await admin.auth().verifyIdToken(idToken);
    req.decodedEmail = decoded.email;
    console.log("Decoded Email:", req.decodedEmail);
  } catch (error) {
    return res.status(401).send({ message: "Unauthorized access" });
  }
  next();
};

const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const e = require("express");
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@cluster0.bwqjvbl.mongodb.net/?appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

const generateTrackingId = () => {
  const timestamp = Date.now().toString(36).toUpperCase(); // Encodes time
  const randomPart = Math.random().toString(36).substring(2, 8).toUpperCase(); // Random string
  return `TID-${timestamp}${randomPart}`;
};

async function run() {
  try {
    // await client.connect(); // Connect client
    const db = client.db("scholarStreamDB");
    const userCollection = db.collection("users");
    const scholarshipCollection = db.collection("scholarships");
    const applicationCollection = db.collection("applications");
    const paymentCollection = db.collection("payments");
    const reviewCollection = db.collection("reviews");

    app.post("/reviews", verifyFBToken, async (req, res) => {
      try {
        const {
          scholarshipId,
          universityName,
          userName,
          userEmail,
          userImage,
          ratingPoint,
          reviewComment,
        } = req.body;

        // Security check
        if (userEmail !== req.decodedEmail) {
          return res.status(403).send({ message: "Forbidden access" });
        }

        // Validation
        if (!scholarshipId || !userEmail || !ratingPoint || !reviewComment) {
          return res.status(400).send({ message: "Missing required fields" });
        }

        // Prevent duplicate review (one review per user per scholarship)
        const alreadyReviewed = await reviewCollection.findOne({
          scholarshipId,
          userEmail,
        });

        if (alreadyReviewed) {
          return res
            .status(409)
            .send({ message: "You already reviewed this scholarship" });
        }

        const reviewDoc = {
          scholarshipId,
          universityName,
          userName,
          userEmail,
          userImage,
          ratingPoint: Number(ratingPoint),
          reviewComment,
          reviewDate: new Date(),
        };

        const result = await reviewCollection.insertOne(reviewDoc);

        res.send({
          success: true,
          message: "Review submitted successfully",
          result,
        });
      } catch (error) {
        console.error("REVIEW POST ERROR:", error);
        res.status(500).send({
          message: "Failed to submit review",
          error: error.message,
        });
      }
    });

    // 2. Get reviews for a specific scholarship
    app.get("/reviews/:scholarshipId", async (req, res) => {
      const { scholarshipId } = req.params;

      const reviews = await reviewCollection
        .find({ scholarshipId })
        .sort({ reviewDate: -1 })
        .toArray();

      res.send(reviews);
    });

    app.get("/my-reviews/:email", async (req, res) => {
      const { email } = req.params;

      const reviews = await reviewCollection
        .find({ userEmail: email })
        .sort({ reviewDate: -1 })
        .toArray();

      res.send(reviews);
    });

    app.delete("/reviews/:id", verifyFBToken, async (req, res) => {
      const id = req.params.id;
      const email = req.decodedEmail;

      const review = await reviewCollection.findOne({ _id: new ObjectId(id) });

      if (!review || review.userEmail !== email) {
        return res.status(403).send({ message: "Forbidden" });
      }

      const result = await reviewCollection.deleteOne({
        _id: new ObjectId(id),
      });

      res.send(result);
    });

    const verifyAdmin = async (req, res, next) => {
      try {
        const email = req.decodedEmail;
        if (!email) return res.status(401).send({ message: "unauthorized" });

        const user = await userCollection.findOne({ email });
        if (!user || user.role !== "admin") {
          return res.status(403).send({ message: "forbidden access" });
        }
        next();
      } catch (err) {
        res.status(500).send({ message: "server error" });
      }
    };

    const verifyAdminOrModerator = async (req, res, next) => {
      const email = req.decodedEmail;
      if (!email) return res.status(401).send({ message: "Unauthorized" });

      const user = await userCollection.findOne({ email });

      if (user?.role !== "admin" && user?.role !== "moderator") {
        return res.status(403).send({ message: "Forbidden" });
      }

      next();
    };

    // users APIs

    app.post("/users", async (req, res) => {
      const user = req.body;
      user.role = "Student";
      user.createdAt = new Date();
      const email = user.email;
      const userExists = await userCollection.findOne({ email });
      if (userExists) {
        return res.send({ message: "User already exists" });
      }
      const result = await userCollection.insertOne(user);
      res.send(result);
    });

    // 1. GET ALL USERS (Verify Admin)
    app.get("/users", verifyFBToken, async (req, res) => {
      const result = await userCollection.find().toArray();
      res.send(result);
    });

    // 2. MAKE ADMIN
    app.patch(
      "/users/admin/:id",
      verifyFBToken,
      verifyAdmin,
      async (req, res) => {
        const id = req.params.id;
        const filter = { _id: new ObjectId(id) };
        const updatedDoc = {
          $set: { role: "admin" },
        };
        const result = await userCollection.updateOne(filter, updatedDoc);
        res.send(result);
      }
    );

    // Make Moderator

    app.patch("/users/moderator/:id", verifyFBToken, async (req, res) => {
      const id = req.params.id;
      const filter = { _id: new ObjectId(id) };
      const updatedDoc = {
        $set: {
          role: "moderator",
        },
      };
      const result = await userCollection.updateOne(filter, updatedDoc);
      res.send(result);
    });

    // Make Student
    app.patch("/users/student/:id", verifyFBToken, async (req, res) => {
      const id = req.params.id;
      const filter = { _id: new ObjectId(id) };
      const updatedDoc = {
        $set: {
          role: "student",
        },
      };
      const result = await userCollection.updateOne(filter, updatedDoc);
      res.send(result);
    });

    // Get specific user by email
    app.get("/users/:email", verifyFBToken, async (req, res) => {
      const email = req.params.email;
      const result = await userCollection.findOne({ email });
      res.send(result);
    });

    // Update user profile details
    app.patch("/users/:email", verifyFBToken, async (req, res) => {
      const email = req.params.email;
      const filter = { email: email };
      const updatedDoc = {
        $set: req.body,
      };
      const result = await userCollection.updateOne(filter, updatedDoc);
      res.send(result);
    });

    app.get("/users/:email/role", async (req, res) => {
      const email = req.params.email;
      const query = { email };
      const user = await userCollection.findOne(query);
      res.send({ role: user?.role || "student" });
    });

    // 3. DELETE USER
    app.delete("/users/:id", verifyFBToken, async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await userCollection.deleteOne(query);
      res.send(result);
    });

    app.post("/create-checkout-session", async (req, res) => {
      const {
        amount,
        scholarshipName,
        universityName,
        scholarshipCategory,
        subjectCategory,
        degree,
        scholarshipId,
        userName,
        userEmail,
        senderEmail,
      } = req.body;

      try {
        const session = await stripe.checkout.sessions.create({
          payment_method_types: ["card"],
          mode: "payment",
          customer_email: senderEmail,
          line_items: [
            {
              price_data: {
                currency: "usd",
                unit_amount: Math.round(amount * 100),
                product_data: { name: scholarshipName },
              },
              quantity: 1,
            },
          ],

          metadata: {
            scholarshipName: String(scholarshipName),
            universityName: String(universityName),
            scholarshipCategory: String(scholarshipCategory),
            subjectCategory: String(subjectCategory),
            degree: String(degree),
            scholarshipId: String(scholarshipId),
            userName: String(userName),
            userEmail: String(userEmail),
          },

          success_url: `${process.env.SITE_URL}/dashboard/payment-success?session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${process.env.SITE_URL}/dashboard/payment-cancel`,
        });

        res.send({ url: session.url });
      } catch (error) {
        res.status(500).send({ error: error.message });
      }
    });

    app.patch("/payment-success", async (req, res) => {
      const sessionId = req.query.session_id;
      const session = await stripe.checkout.sessions.retrieve(sessionId);

      if (session.payment_status !== "paid") {
        return res.status(400).send({ message: "Payment not completed" });
      }

      const transactionId = session.payment_intent;

      const exists = await paymentCollection.findOne({ transactionId });
      if (exists) {
        return res.send({ message: "Already recorded" });
      }

      const trackingId = generateTrackingId();

      const {
        scholarshipName,
        universityName,
        scholarshipCategory,
        subjectCategory,
        degree,
        scholarshipId,
        userName,
        userEmail,
      } = session.metadata;

      const applicationFees = session.amount_total / 100;

      const applicationData = {
        scholarshipName,
        universityName,
        scholarshipCategory,
        subjectCategory,
        degree,
        scholarshipId,
        userName,
        userEmail,

        paymentStatus: "Paid",
        applicationStatus: "pending",
        trackingId,
        applicationFees,
        transactionId,
        appliedDate: new Date(),
      };

      const appResult = await applicationCollection.insertOne(applicationData);

      await paymentCollection.insertOne({
        amount: applicationFees,
        transactionId,
        customerEmail: session.customer_email,
        trackingId,
        createdAt: new Date(),
      });

      res.send({
        success: true,
        applicationId: appResult.insertedId,
        trackingId,
      });
    });

    // --- Applications API ---
    app.post("/applications", async (req, res) => {
      const result = await applicationCollection.insertOne(req.body);
      res.send(result);
    });

    app.get(
      "/applications",
      verifyFBToken,
      verifyAdminOrModerator,
      async (req, res) => {
        const searchText = req.query.searchText || "";

        const query = searchText
          ? {
              $or: [
                { scholarshipName: { $regex: searchText, $options: "i" } },
                { universityName: { $regex: searchText, $options: "i" } },
                { userEmail: { $regex: searchText, $options: "i" } },
              ],
            }
          : {};

        const applications = await applicationCollection
          .find(query)
          .sort({ appliedDate: -1 })
          .toArray();

        res.send(applications);
      }
    );

    app.patch(
      "/applications/:id",
      verifyFBToken,
      verifyAdminOrModerator,
      async (req, res) => {
        const { id } = req.params;
        const { applicationStatus, feedback } = req.body;

        const result = await applicationCollection.updateOne(
          { _id: new ObjectId(id) },
          {
            $set: {
              applicationStatus,
              feedback,
              updatedAt: new Date(),
            },
          }
        );

        res.send(result);
      }
    );

    app.delete(
      "/applications/:id",
      verifyFBToken,
      verifyAdminOrModerator,
      async (req, res) => {
        const id = req.params.id;

        const result = await applicationCollection.deleteOne({
          _id: new ObjectId(id),
        });

        res.send(result);
      }
    );

    app.get("/scholarships", async (req, res) => {
      try {
        const {
          searchText = "",
          scholarshipCategory,
          subjectCategory,
          location,
          page = 1,
          limit = 6,
        } = req.query;

        const query = {};

        // Search by name, university, degree
        if (searchText) {
          query.$or = [
            { scholarshipName: { $regex: searchText, $options: "i" } },
            { universityName: { $regex: searchText, $options: "i" } },
            { degree: { $regex: searchText, $options: "i" } },
          ];
        }

        // Filters
        if (scholarshipCategory)
          query.scholarshipCategory = scholarshipCategory;
        if (subjectCategory) query.subjectCategory = subjectCategory;
        if (location) query.location = location;

        const pageInt = parseInt(page);
        const limitInt = parseInt(limit);

        const total = await scholarshipCollection.countDocuments(query);

        const scholarships = await scholarshipCollection
          .find(query)
          .sort({ createdAt: -1 })
          .skip((pageInt - 1) * limitInt)
          .limit(limitInt)
          .toArray();

        res.send({ scholarships, total });
      } catch (err) {
        console.error(err);
        res.status(500).send({
          message: "Failed to fetch scholarships",
          error: err.message,
        });
      }
    });

    app.get("/admin-stats", verifyFBToken, verifyAdmin, async (req, res) => {
      try {
        const users = await userCollection.estimatedDocumentCount();
        const scholarships =
          await scholarshipCollection.estimatedDocumentCount();
        const applications =
          await applicationCollection.estimatedDocumentCount();

        const result = await applicationCollection
          .aggregate([
            {
              $match: {
                applicationFees: { $exists: true, $ne: null }, // Only process valid documents
                paymentStatus: "Paid",
              },
            },
            {
              $group: {
                _id: null,
                totalRevenue: {
                  $sum: {
                    $convert: {
                      input: "$applicationFees",
                      to: "double",
                      onError: 0,
                      onNull: 0,
                    },
                  },
                },
              },
            },
          ])
          .toArray();

        const revenue = result.length > 0 ? result[0].totalRevenue : 0;

        const chartData = await applicationCollection
          .aggregate([
            { $group: { _id: "$scholarshipCategory", count: { $sum: 1 } } },
            { $project: { _id: 0, category: "$_id", count: 1 } },
          ])
          .toArray();

        res.send({ users, scholarships, applications, revenue, chartData });
      } catch (error) {
        console.error("ADMIN STATS ERROR:", error); // Check your terminal for this!
        res
          .status(500)
          .send({ message: "Error calculating stats", error: error.message });
      }
    });

    app.get("/scholarships/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await scholarshipCollection.findOne(query);
      res.send(result);
    });

    // --- User-Specific Application Routes ---

    // Get applications for the logged-in student
    app.get("/my-applications/:email", verifyFBToken, async (req, res) => {
      const email = req.params.email;
      const decodedEmail = req.decodedEmail;

      if (email !== decodedEmail) {
        return res.status(403).send({ message: "Forbidden access" });
      }

      const query = { userEmail: email };
      const result = await applicationCollection
        .find(query)
        .sort({ appliedDate: -1 })
        .toArray();
      res.send(result);
    });
    app.get("/recent-applications/:email", verifyFBToken, async (req, res) => {
      const email = req.params.email;
      const decodedEmail = req.decodedEmail;

      if (email !== decodedEmail) {
        return res.status(403).send({ message: "Forbidden access" });
      }

      const query = { userEmail: email };
      const result = await applicationCollection
        .find(query)
        .sort({ appliedDate: -1 })
        .limit(3)
        .toArray();
      res.send(result);
    });

    // Delete an application (Student can cancel their own)
    app.delete("/applications/:id", verifyFBToken, async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };

      // Optional: Check if application is already 'completed' before allowing delete
      const application = await applicationCollection.findOne(query);
      if (application?.applicationStatus === "completed") {
        return res
          .status(400)
          .send({ message: "Cannot delete a completed application" });
      }

      const result = await applicationCollection.deleteOne(query);
      res.send(result);
    });

    //payment realted APIs
    app.get("/payments", verifyFBToken, async (req, res) => {
      const email = req.query.email;
      const query = {};
      console.log("header", req.headers);
      if (email) {
        query.customerEmail = email;

        if (email !== req.decodedEmail) {
          return res.status(403).send({ message: "Forbidden access" });
        }
      }
      const cursor = paymentCollection.find(query).sort({ _id: -1 });
      const result = await cursor.toArray();
      res.send(result);
    });

    // featured scholarships
    app.get("/featured-scholarships", async (req, res) => {
      const result = await scholarshipCollection
        .find()
        .limit(3)
        .sort({ _id: -1 })
        .toArray();
      res.send(result);
    });

    console.log("MongoDB Connected!");
  } finally {
    // Keep connection open
  }
}
run().catch(console.dir);

app.get("/", (req, res) => res.send("ScholarStream Server Running"));
app.listen(port, () => console.log(`Server on port ${port}`));
