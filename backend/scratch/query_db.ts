import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://codeyxAdmin:Ruchika7878@cluster0.bubjmca.mongodb.net/codeyx?retryWrites=true&w=majority&appName=Cluster0';
console.log('Connecting to:', MONGODB_URI);

async function main() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB!');

  const UniversitySchema = new mongoose.Schema({}, { strict: false });
  const UniversityModel = mongoose.model('University', UniversitySchema, 'universities');

  const universities = await UniversityModel.find({});
  console.log(`\n--- UNIVERSITIES (${universities.length}) ---`);
  universities.forEach((u: any) => {
    console.log(`ID: ${u._id}, Name: ${u.name}, Normalized: ${u.normalizedName}, Verified: ${u.verified}`);
  });

  await mongoose.disconnect();
}

main().catch(err => {
  console.error(err);
});
