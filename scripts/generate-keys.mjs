import crypto from 'crypto';
import webpush from 'web-push';

const vapidKeys = webpush.generateVAPIDKeys();
const nextAuthSecret = crypto.randomBytes(32).toString('hex');
const anonymitySecret = crypto.randomBytes(32).toString('hex');
const cronSecret = crypto.randomBytes(32).toString('hex');

console.log(JSON.stringify({
  nextAuthSecret,
  anonymitySecret,
  cronSecret,
  vapidPublicKey: vapidKeys.publicKey,
  vapidPrivateKey: vapidKeys.privateKey
}));
