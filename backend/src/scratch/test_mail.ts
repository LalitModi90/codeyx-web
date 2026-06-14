import dotenv from 'dotenv';
dotenv.config();
import { sendUniversityRejectionEmail } from '../services/mail.service';

const run = async () => {
  console.log('Sending test rejection email...');
  console.log('EMAIL_USER:', process.env.EMAIL_USER);
  console.log('EMAIL_PASS:', process.env.EMAIL_PASS ? '********' : 'NOT SET');

  const result = await sendUniversityRejectionEmail(
    process.env.TEST_EMAIL || 'test@example.com',
    'Test User',
    'Test University'

  );

  if (result) {
    console.log('Test email send returned success:', result);
  } else {
    console.error('Test email send FAILED.');
  }
};

run();
