import express from "express";

const app = express();

app.use(express.json());

const port =process.env.PORT || 3001;

app.listen(port, () =>{
  console.log(`HTTP server running on ${port}`);
})