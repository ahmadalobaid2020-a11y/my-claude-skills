// The videos shown on the page. One entry per video, newest first.
//
//   title        the name shown on the card and in the reel
//   category     the row it sits in on the home page
//   src          a file in this folder ("media/clip.mp4"), a direct .mp4/.webm link,
//                a YouTube link (watch, shorts or youtu.be) or a Google Drive file link
//   poster       optional picture shown before the video plays
//   description  optional line shown under the title
//   featured     optional, true puts the video in the banner at the top
//
// Example:
//   { title: "My first reel", category: "Stories", src: "media/first.mp4",
//     description: "A short line about it.", featured: true },

window.REELS = [
  {"title": "Ameen and the Fake Bank Call", "category": "Ameen", "src": "media/ameen-05-fake-bank-call.mp4", "poster": "../reels/media/ameen-05-fake-bank-call.jpg", "description": "A caller claims to be the bank and asks for the PIN. Ameen has the right department for him: the drawer."},
  {"title": "Ameen and the “You Won a Car!” Message", "category": "Ameen", "src": "media/ameen-04-car-prize.mp4", "poster": "../reels/media/ameen-04-car-prize.jpg", "description": "A prize message asks for the verification code. Ameen celebrates, then catches himself before sending it."},
  {"title": "Ameen and Two-Step Verification", "category": "Ameen", "src": "media/ameen-03-two-step.mp4", "poster": "../reels/media/ameen-03-two-step.jpg", "description": "A password alone is not enough. Turn on two-step verification."},
  {"title": "Ameen and the Free Café Wi-Fi", "category": "Ameen", "src": "media/ameen-02-cafe-wifi.mp4", "poster": "../reels/media/ameen-02-cafe-wifi.jpg", "description": "An open network with no password at the café. Ameen thinks twice before connecting."},
  {"title": "Ameen and the Fake Delivery Text", "category": "Ameen", "src": "media/ameen-01-fake-delivery.mp4", "poster": "../reels/media/ameen-01-fake-delivery.jpg", "description": "A text says your package is on hold, with a link. Ameen does not tap it."},
];
