// Import the functions you need from the SDKs you need
const { initializeApp } = require('firebase/app');
const { getAuth } = require('firebase-admin/auth');
const { credential } = require('firebase-admin');

// TODO: Add your service account key file
const serviceAccount = require('../../serviceAccountKey.json'); // You need to download this from Firebase Console

// TODO: Add your Firebase project configuration
const firebaseConfig = {
  apiKey: "AIzaSyDAityxmske2huVqGqy0-eW24RXzw87A6A",
  authDomain: "worksight-health.firebaseapp.com",
  projectId: "worksight-health",
  storageBucket: "worksight-health.appspot.com",
  messagingSenderId: "985656266124",
  appId: "1:985656266124:web:6b5187983f0b8143f61aa9"
};


const app = initializeApp({
  credential: credential.cert(serviceAccount),
  databaseURL: `https://${firebaseConfig.projectId}.firebaseio.com`
});


// The UID of the user you want to make an admin
const uid = 'PEGA_TU_UID_DE_ADMIN_AQUI';

getAuth(app)
  .setCustomUserClaims(uid, { admin: true })
  .then(() => {
    console.log('Successfully set admin claim for user:', uid);
    process.exit(0);
  })
  .catch((error) => {
    console.log('Error setting admin claim:', error);
    process.exit(1);
  });
