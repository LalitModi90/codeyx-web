import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { University } from './src/models/university.model';
import { normalizeUniversityName } from './src/controllers/university.controller';

dotenv.config();

const customUniversities = [
  // Gujarat
  "Gujarat Technological University",
  "Gati Shakti Vishwavidyalaya",
  "Dhirubhai Ambani Institute of Information and Communication Technology",
  "Institute of Infrastructure Technology Research and Management",
  "Pandit Deendayal Energy University",
  "Nirma University",
  "Charotar University of Science and Technology",
  "Dharmsinh Desai University",
  // Maharashtra
  "Dr. Babasaheb Ambedkar Technological University",
  "COEP Technological University",
  "Indian Institute of Technology Bombay",
  "Visvesvaraya National Institute of Technology",
  "MIT World Peace University",
  // Rajasthan
  "Rajasthan Technical University",
  "Birla Institute of Technology and Science Pilani",
  "Malaviya National Institute of Technology Jaipur",
  "Indian Institute of Technology Jodhpur",
  // Karnataka
  "Visvesvaraya Technological University",
  "Indian Institute of Science",
  "National Institute of Technology Karnataka",
  "Indian Institute of Technology Dharwad",
  "International Institute of Information Technology Bangalore",
  // Tamil Nadu
  "Anna University",
  "Indian Institute of Technology Madras",
  "National Institute of Technology Tiruchirappalli",
  "Vellore Institute of Technology",
  "SRM Institute of Science and Technology",
  // Telangana
  "Jawaharlal Nehru Technological University Hyderabad",
  "Indian Institute of Technology Hyderabad",
  "International Institute of Information Technology Hyderabad",
  // Andhra Pradesh
  "Jawaharlal Nehru Technological University Anantapur",
  "Jawaharlal Nehru Technological University Kakinada",
  "VIT-AP University",
  "SRM University AP",
  "GITAM Deemed University",
  // Kerala
  "APJ Abdul Kalam Technological University",
  "Indian Institute of Technology Palakkad",
  "National Institute of Technology Calicut",
  "Cochin University of Science and Technology",
  // Uttar Pradesh
  "Dr APJ Abdul Kalam Technical University",
  "Indian Institute of Technology Kanpur",
  "Indian Institute of Information Technology Allahabad",
  "Harcourt Butler Technical University",
  // Delhi
  "Indian Institute of Technology Delhi",
  "Indraprastha Institute of Information Technology Delhi",
  "Delhi Technological University",
  "Netaji Subhas University of Technology",
  // Madhya Pradesh
  "Indian Institute of Technology Indore",
  "IIITDM Jabalpur",
  "Rajiv Gandhi Proudyogiki Vishwavidyalaya",
  "ABV-IIITM Gwalior",
  // Haryana
  "National Institute of Technology Kurukshetra",
  "Deenbandhu Chhotu Ram University of Science and Technology",
  "YMCA University of Science and Technology",
  // Punjab
  "Indian Institute of Technology Ropar",
  "Dr BR Ambedkar National Institute of Technology Jalandhar",
  "IK Gujral Punjab Technical University",
  "Thapar Institute of Engineering and Technology",
  // West Bengal
  "Indian Institute of Technology Kharagpur",
  "Jadavpur University",
  "IIEST Shibpur",
  "NIT Durgapur",
  // Odisha
  "Indian Institute of Technology Bhubaneswar",
  "National Institute of Technology Rourkela",
  "Veer Surendra Sai University of Technology",
  "KIIT University",
  // Bihar
  "Indian Institute of Technology Patna",
  "National Institute of Technology Patna",
  "IIIT Bhagalpur",
  // Jharkhand
  "Indian Institute of Technology ISM Dhanbad",
  "National Institute of Technology Jamshedpur",
  "BIT Mesra",
  // Chhattisgarh
  "National Institute of Technology Raipur",
  "IIIT Naya Raipur",
  "Chhattisgarh Swami Vivekanand Technical University",
  // Assam
  "Indian Institute of Technology Guwahati",
  "National Institute of Technology Silchar",
  "IIIT Guwahati",
  // Uttarakhand
  "Indian Institute of Technology Roorkee",
  "University of Petroleum and Energy Studies",
  "Graphic Era University",
  // Himachal Pradesh
  "Indian Institute of Technology Mandi",
  "National Institute of Technology Hamirpur",
  // Jammu & Kashmir
  "Indian Institute of Technology Jammu",
  "National Institute of Technology Srinagar",
  // North-East
  "North Eastern Regional Institute of Science and Technology",
  "National Institute of Technology Sikkim",
  "National Institute of Technology Meghalaya",
  "National Institute of Technology Manipur",
  "IIIT Manipur",
  "National Institute of Technology Agartala",
  "National Institute of Technology Nagaland",
  "National Institute of Technology Mizoram",
  // Goa
  "Indian Institute of Technology Goa",
  "BITS Pilani Goa Campus"
];

const seedCustomDB = async () => {
  try {
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      throw new Error('MONGODB_URI is not set in env');
    }
    
    console.log(`Connecting to MongoDB...`);
    await mongoose.connect(mongoUri);
    console.log('Connected to Database');

    let addedCount = 0;
    let skippedCount = 0;

    console.log('\n--- Seeding Custom Universities ---');
    for (const name of customUniversities) {
      const normalizedName = normalizeUniversityName(name);

      const exists = await University.findOne({ normalizedName });
      if (!exists) {
        await University.create({
          name,
          normalizedName,
          country: 'India',
          verified: true,
          status: 'approved'
        });
        addedCount++;
        console.log(`Added: ${name}`);
      } else {
        skippedCount++;
        console.log(`Skipped (Already exists): ${name}`);
      }
    }

    console.log(`\n✅ Custom Seeding Complete!`);
    console.log(`Added: ${addedCount} | Skipped: ${skippedCount}`);
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

seedCustomDB();
