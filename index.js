const express = require('express'); 
const app = express(); 
const PORT = process.env.PORT || 3000; 
const path = require('path'); 
const cors = require('cors');
app.use(cors());  
app.use(express.json()); // the servers read thr json data from post and put goes to request


// Load the password from config.env
require("dotenv").config({ path: "./config.env" });

// MongoDB connection
const { MongoClient, ObjectId } = require("mongodb"); 
const uri = process.env.MONGODB_PREFIX +
            process.env.MONGODB_USERNAME + ":" +
            process.env.MONGODB_PASSWORD +
            process.env.MONGODB_URL; //join the parts into full connection address
const client = new MongoClient(uri);
const db = client.db("afterschool"); // make the connection and pick the data afterschool

async function connectToMongoDB() {
  try {
    await client.connect();
    console.log("You successfully connected to MongoDB!");
    return client;
  } catch (err) {
    console.dir(err);
  }
}
connectToMongoDB();  // connectsto mongodb 

// Logger (morgan) print for each get lessons = method address ,status,size and time
var morgan = require('morgan')
app.use(morgan(':method :url :status :res[content-length] - :response-time ms'));

// Logger middleware: outputs all requests to the console 
app.use((req, res, next) => {
    console.log('Incoming request: ' + req.method + ' from: ' + req.url);
    next();
});

// Static file middleware: send the picture from the folders
app.use('/images', express.static(path.join(__dirname, 'images')));

// If the image does not exist it said say image not found
app.use('/images', (req, res) => {
    res.status(404).send("Image not found !");
});

// 
// GET: home page message
app.get('/', function(request, response) {
    response.send("Welcome to the After School Lessons API. Try /lessons");
});

// GET: all lessons
app.get('/lessons', async function(request, response) {
    try {
        let collection = await db.collection("lessons"); //picks the lessons collections
        let results = await collection.find({}).toArray(); 
        response.send(results); //send it to the website
    } catch (err) {
        response.status(500).send("Error getting lessons"); 
    }
});

// GET: search lessons (challenge task)

app.get('/search', async function(request, response) {
    try {
        let searchText = (request.query.q || "").toLowerCase();
        let collection = await db.collection("lessons");
        let lessons = await collection.find({}).toArray();
        let results = lessons.filter(function(lesson) {     //filters the lessons only if the word is inside include
            return lesson.subject.toLowerCase().includes(searchText) ||
                   lesson.location.toLowerCase().includes(searchText) ||
                   String(lesson.price).includes(searchText) ||     
                   String(lesson.spaces).includes(searchText);
        });
        response.send(results);
    } catch (err) {
        response.status(500).send("Error searching lessons");
    }
});

// POST: save a new order
app.post("/orders", async function(request, response){
    try {
        var body = request.body;   
                if (!body.name || !body.phone) {  // check if the name and phone are present in the body
            return response.status(400).send("Name and phone are required");   
        }
        console.log(body);  // print the order to the console
        let collection = await db.collection("orders");  
        let result = await collection.insertOne(body);  // insert the order into the collection
        response.send(result); 
    } catch (err) {
        response.status(500).send("Error saving order");
    }
});

// PUT: update any attribute of a lesson (e.g. spaces)
app.put("/lessons/:_id", async function(request, response) {    
    try {
        let collection = await db.collection("lessons");   // pick the lessons collection
        const query = { _id: new ObjectId(request.params._id) };  
        const updates = {    // the new values are in the body of the request, so we read them from there
            $set: request.body    
        };
        let result = await collection.updateOne(query, updates);     // update the lesson in the collection
                if (result.matchedCount === 0) {                   
            return response.status(404).send("Lesson not found");
        }
        response.send(result);    
    } catch (err) {
        response.status(500).send("Error updating lesson");  
    }
});


// GET: all orders
app.get('/orders', async function(request, response) {   
    try {
        let collection = await db.collection("orders");      // pick the orders collection
        let results = await collection.find({}).toArray();    
        response.send(results);                                
    } catch (err) {
        response.status(500).send("Error getting orders");
    }
});

// GET: one lesson by its _id
app.get('/lessons/:_id', async function(request, response) {       
    try {
        let collection = await db.collection("lessons");
        let lesson = await collection.findOne({ _id: new ObjectId(request.params._id) });          // find the lesson with the given _id and convert it to an ObjectId
        response.send(lesson);
    } catch (err) {
        response.status(500).send("Error getting lesson");  // if any error occurs, send a 500 error
    }
});
// Any other address
app.use((req, res) => {    
    res.status(404).send("Page not found !")  
});

app.listen(PORT, () => {  
    console.log(`Server running at http://localhost:${PORT}/`);  
})