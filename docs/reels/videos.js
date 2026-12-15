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
  {"title": "أمين واتصال البنك المزيف", "category": "أمين", "src": "media/ameen-05-fake-bank-call.mp4", "poster": "../reels/media/ameen-05-fake-bank-call.jpg", "description": "متصل يدّعي أنه البنك ويطلب الرقم السري للتحديث. أمين عنده القسم المناسب له: الدرج."},
  {"title": "أمين ورسالة «ربحت سيارة!»", "category": "أمين", "src": "media/ameen-04-car-prize.mp4", "poster": "../reels/media/ameen-04-car-prize.jpg", "description": "رسالة جائزة تطلب رمز التحقق. أمين فرح لحظة، ثم انتبه قبل أن يرسله."},
  {"title": "أمين والتحقق بخطوتين", "category": "أمين", "src": "media/ameen-03-two-step.mp4", "poster": "../reels/media/ameen-03-two-step.jpg", "description": "كلمة المرور وحدها لا تكفي. فعّل التحقق بخطوتين."},
  {"title": "أمين وواي فاي المقهى المجاني", "category": "أمين", "src": "media/ameen-02-cafe-wifi.mp4", "poster": "../reels/media/ameen-02-cafe-wifi.jpg", "description": "شبكة مفتوحة بلا كلمة مرور في المقهى. أمين يفكر مرتين قبل أن يتصل."},
  {"title": "أمين ورسالة الشحنة المزيفة", "category": "أمين", "src": "media/ameen-01-fake-delivery.mp4", "poster": "../reels/media/ameen-01-fake-delivery.jpg", "description": "رسالة تقول إن شحنتك معلّقة ومعها رابط. أمين لا يضغط."},
  {"title": "٥٦ مهارة موشن جرافيك في مستودع واحد", "category": "مهارات Claude", "src": "https://www.youtube.com/shorts/8IuSblo3M0c", "description": "٥٦ مهارة مقسّمة ١٩ حزمة: للريلز، للإعلانات، للشروحات ورسوم البيانات.", "featured": true},
  {"title": "Claude يشتغل كمصمم موشن: bang-motion", "category": "مهارات Claude", "src": "https://www.youtube.com/shorts/_NKwg275Yq4", "description": "افتتاحيات، عروض منتجات، عناوين متحركة وشروحات، وكلها ملف واحد يشتغل في المتصفح."},
  {"title": "حوّل مشروعك لفيديو إعلان بكلمة وحدة: brag", "category": "مهارات Claude", "src": "https://www.youtube.com/shorts/TSylcfSbPcg", "description": "مهارة تحوّل مشروعك لفيديو إعلان قصير، معه موسيقى وحركة ونص جاهز للنشر."},
  {"title": "إعلان لمنتجك بدون مصمم: مهارة عليها +٢٢ ألف نجمة", "category": "مهارات Claude", "src": "https://www.youtube.com/shorts/gJl9a5PghYk", "description": "ياخذ لقطات من صفحاتك ويرتبها على الإيقاع ويعطيك فيديو قابل للتعديل."},
  {"title": "Heckle and Jeckle: The Huge Cartoon Magpies Nobody Remembers", "category": "Cartoons", "src": "https://www.youtube.com/shorts/UOpdfdMQR24"},
  {"title": "HTML يطلع فيديو: مهارة عليها +٩٠ ألف نجمة", "category": "مهارات Claude", "src": "https://www.youtube.com/shorts/U6zEntKyWEo", "description": "تكتب الفيديو بـ HTML وتطلّعه MP4."},
  {"title": "Gravity Falls Hid Secret Codes in Its End Credits", "category": "Cartoons", "src": "https://www.youtube.com/shorts/Mo16yqVxD58"},
  {"title": "٥ خطوات تخلي Claude يفهمك من أول رسالة", "category": "مهارات Claude", "src": "https://www.youtube.com/shorts/KuBrEym6rfw", "description": "خمس خطوات تسويها مرة وحدة، وما تحتاج تشرح له من أنت كل مرة."},
  {"title": "٦٦ مهارة في Claude أثبّتها بأمر واحد", "category": "مهارات Claude", "src": "https://www.youtube.com/shorts/6egJW9kTt3w", "description": "كيف تحفظ مهارات Claude Code في مستودع واحد وتثبّتها على أي جهاز جديد بأمر واحد."},
  {"title": "The Radio That Never Stopped: The Sadowski Family Mystery", "category": "Scary stories", "src": "https://www.youtube.com/shorts/wUGIS9P7bNs"},
  {"title": "Why Page 21 Made Him Resign | The Nordahl Station Mystery", "category": "Scary stories", "src": "https://www.youtube.com/shorts/yn29ioj5DIA"},
  {"title": "The Redacted Renner Station Frequency | Scary Story", "category": "Scary stories", "src": "https://www.youtube.com/shorts/Lb0gdc3MoSM"},
  {"title": "The Mystery of the Stenberg Station Watch", "category": "Scary stories", "src": "https://www.youtube.com/shorts/B3n32AckBX8"},
  {"title": "The Liwanag Watch That Shouldn't Exist", "category": "Scary stories", "src": "https://www.youtube.com/shorts/usHyieb1xJk"},
  {"title": "The Arriaga Family Disappearance: The Mystery of the Warm Mirror", "category": "Scary stories", "src": "https://www.youtube.com/shorts/tuAKb7jwLnc"},
  {"title": "The Frozen Hallways of Wiebe Station | Scary Story", "category": "Scary stories", "src": "https://www.youtube.com/shorts/jCX4Bo2L6G8"},
  {"title": "The Sandoval Hacienda Cover-Up: What They Paved Over", "category": "Scary stories", "src": "https://www.youtube.com/shorts/Gr1VtNRZOKI"},
  {"title": "The Chilling Final Broadcast of Marek Prochazka", "category": "Scary stories", "src": "https://www.youtube.com/shorts/UXwARvsSGuo"},
  {"title": "The Sigurdson Transit Terminal Audio Leak", "category": "Scary stories", "src": "https://www.youtube.com/shorts/88htffYWnaQ"},
  {"title": "Dashcam Footage Police Tried To Hide | The Gatdula Family Vanishing", "category": "Scary stories", "src": "https://www.youtube.com/shorts/iAbEXfXs8eM"},
  {"title": "The Scariest Radio Broadcast Ever Erased | Bjornstad Station", "category": "Scary stories", "src": "https://www.youtube.com/shorts/9VoHe_67Yyg"},
  {"title": "The Redacted Schroeder Island Dietrich Files", "category": "Scary stories", "src": "https://www.youtube.com/shorts/HIrCYL5z-QY"},
  {"title": "The Birtwistle Lighthouse Cover-Up", "category": "Scary stories", "src": "https://www.youtube.com/shorts/0BP7mSo41-M"},
  {"title": "What was hidden under the floorboards of Room 12?", "category": "Scary stories", "src": "https://www.youtube.com/shorts/5yZwgI9oB0I"},
  {"title": "The Pelletier Light Keeper's Final Log: The Shadowless Family", "category": "Scary stories", "src": "https://www.youtube.com/shorts/0pvCXkWpFHI"},
  {"title": "The Tabios Vessel's Unopened Black Box", "category": "Scary stories", "src": "https://www.youtube.com/shorts/9Y6uP-U7ieU"},
  {"title": "The Missing 48 Hours of the S.S. Radebe Lights", "category": "Scary stories", "src": "https://www.youtube.com/shorts/QeMgrBNY0aE"},
  {"title": "The Dimitrov Highway Dashcam Mystery", "category": "Scary stories", "src": "https://www.youtube.com/shorts/ac7m8U2sR2o"},
  {"title": "The Durkan Slope Ski Lift Terror: The Mystery of the Loftus Family", "category": "Scary stories", "src": "https://www.youtube.com/shorts/obksEWa6f7s"},
  {"title": "The Impossible Locket: The Ledbetter Mine Disappearance", "category": "Scary stories", "src": "https://www.youtube.com/shorts/O32hN7BfS6Y"},
  {"title": "The Midnight Driver of Duggan Road: An Unsolved Mystery", "category": "Scary stories", "src": "https://www.youtube.com/shorts/WuGos8ZaspY"},
  {"title": "The Terrifying Discovery at Sadowski Academy", "category": "Scary stories", "src": "https://www.youtube.com/shorts/rtCmuvOTVzg"},
  {"title": "The Terrifying Mystery of the Doane Heights Polaroid", "category": "Scary stories", "src": "https://www.youtube.com/shorts/aORalwzQB3Q"},
  {"title": "The Garza Vessel Ghost Log Discrepancy", "category": "Scary stories", "src": "https://www.youtube.com/shorts/7uA_-XJ6dw8"},
  {"title": "The Vanishing of the Barrientos Family | Oyarzo Tower Mystery", "category": "Scary stories", "src": "https://www.youtube.com/shorts/UMuV9EjFHpw"},
  {"title": "The Burgess Family's Lothrop Ski Lodge Tape | Unexplained Mystery", "category": "Scary stories", "src": "https://www.youtube.com/shorts/P-I2M9McH5s"},
  {"title": "The MacGillivray Tape: What Really Happened at Nicolson Lighthouse?", "category": "Scary stories", "src": "https://www.youtube.com/shorts/dDBMfAwv1s0"},
  {"title": "The Bezuidenhout Motel Mystery: The Redacted Ledger", "category": "Scary stories", "src": "https://www.youtube.com/shorts/l1vPppFP-jw"},
  {"title": "The Winslow Family's Last Night at Tuttle Shores | Scary Story", "category": "Scary stories", "src": "https://www.youtube.com/shorts/xB6LDybBDwU"},
  {"title": "The Trezise Family's Silent Lighthouse: An Unsolved Mystery", "category": "Scary stories", "src": "https://www.youtube.com/shorts/rJfAFjOWIxU"},
  {"title": "The Empty Cabin: A Family Vanishes From a Locked Room", "category": "Scary stories", "src": "https://www.youtube.com/shorts/ycBZ4Q-qoT8"},
  {"title": "The Escamilla Family Disappearance: The Cracked Doll Mystery", "category": "Scary stories", "src": "https://www.youtube.com/shorts/Qch-1plPRy4"},
  {"title": "The Sundqvist Base Security Footage Leak | Scary Found Footage", "category": "Scary stories", "src": "https://www.youtube.com/shorts/sRAoKpEDPOY"},
  {"title": "The Sandvik Family Never Left Stensrud Mine", "category": "Scary stories", "src": "https://www.youtube.com/shorts/mlRl104fq2M"},
  {"title": "The Larrea Family Disappearance: The Returned Luggage", "category": "Scary stories", "src": "https://www.youtube.com/shorts/N5gINNlDTf4"},
  {"title": "The Terrifying Mystery of the Arkwright Road Dashcam", "category": "Scary stories", "src": "https://www.youtube.com/shorts/jNuFESrrl98"},
  {"title": "The Bencomo Apartments' Hidden Corridor Tapes", "category": "Scary stories", "src": "https://www.youtube.com/shorts/EkYAedecxes"},
  {"title": "The Microphone That Kept Recording After They Vanished", "category": "Scary stories", "src": "https://www.youtube.com/shorts/f6ug3xNJiic"},
];
