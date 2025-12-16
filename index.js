const express = require("express");
const cors = require("cors");
const app = express();
const port = process.env.PORT || 3000;
require("dotenv").config();

// Middleware
app.use(express.json());
app.use(cors());

const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASSWORD}@cluster0.bwqjvbl.mongodb.net/?appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});
async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();

    const db = client.db("scholarStreamDB");
    const scholarshipCollection = db.collection("scholarships");

    //Schorlarships API
    app.get("/scholarships", async (req, res) => {
      const query = {};

      const cursor = scholarshipCollection.find(query);
      const result = await cursor.toArray();
      res.send(result);
    });
    app.post("/scholarships", async (req, res) => {
      const newScholarship = req.body;

      const result = await scholarshipCollection.insertOne(newScholarship);
      res.send(result);
    });

    app.get("/scholarships/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const scholarship = await scholarshipCollection.findOne(query);
      res.send(scholarship);
    });

    app.get("/featured-scholarships", async (req, res) => {
      try {
        const result = await scholarshipCollection
          .find()
          .project({ scholarshipDescription: 0 })
          .sort({ createdAt: -1 })
          .limit(6)
          .toArray();
        res.status(200).json(result);
      } catch (error) {
        res
          .status(500)
          .json({ message: "Failed to fetch scholarships", error });
      }
    });

    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log(
      "Pinged your deployment. You successfully connected to MongoDB!"
    );
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
