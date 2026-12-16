// The videos shown on the page. One entry per video, newest first.
//
//   title        the name shown on the card and in the reel
//   category     the row it sits in on the home page
//   src          a file in this folder ("media/clip.mp4"), a direct .mp4/.webm link,
//                a YouTube link (watch, shorts or youtu.be) or a Google Drive file link
//   poster       optional picture shown before the video plays
//   description  optional line shown under the title
//   focus        optional, where to look when a tall video is cropped wide, as "x% y%"
//   featured     optional, true puts the video in the banner at the top
//
// Example:
//   { title: "My first reel", category: "Stories", src: "media/first.mp4",
//     description: "A short line about it.", featured: true },

window.REELS = [
  {"title": "The Free Charger", "category": "Ameen", "src": "media/ameen-06-free-charger.mp4", "poster": "../reels/media/ameen-06-free-charger.jpg", "focus": "50% 32%", "description": "3% battery and a free USB port. What's it really after?"},
  {"title": "Fake Bank Call", "category": "Ameen", "src": "media/ameen-05-fake-bank-call.mp4", "poster": "../reels/media/ameen-05-fake-bank-call.jpg", "focus": "50% 30%", "description": "“Your bank” wants his PIN. Watch where the call ends up."},
  {"title": "You Won a Car!", "category": "Ameen", "src": "media/ameen-04-car-prize.mp4", "poster": "../reels/media/ameen-04-car-prize.jpg", "focus": "50% 52%", "description": "A free car, one code away. What's the catch?"},
  {"title": "Two-Step Verification", "category": "Ameen", "src": "media/ameen-03-two-step.mp4", "poster": "../reels/media/ameen-03-two-step.jpg", "focus": "50% 32%", "description": "Think your password is enough? Watch this."},
  {"title": "Free Café Wi-Fi", "category": "Ameen", "src": "media/ameen-02-cafe-wifi.mp4", "poster": "../reels/media/ameen-02-cafe-wifi.jpg", "focus": "50% 34%", "description": "Free Wi-Fi, no password. What could go wrong?"},
  {"title": "Fake Delivery Text", "category": "Ameen", "src": "media/ameen-01-fake-delivery.mp4", "poster": "../reels/media/ameen-01-fake-delivery.jpg", "focus": "50% 58%", "description": "“Your package is on hold.” Would you tap the link?"},
];
