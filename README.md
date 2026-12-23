# আড্ডা (Adda) — HTML, CSS, JS সোশ্যাল মিডিয়া সাইট

**আড্ডা** হলো একটি দ্রুত, রেসপন্সিভ বাংলা সোশ্যাল মিডিয়া কমিউনিটি সাইট। এটি সম্পূর্ণ **পিওর HTML, CSS এবং JavaScript (ES Modules)** দিয়ে তৈরি — কোনো বিল্ড টুল ছাড়াই সরাসরি **GitHub Pages**-এ হোস্ট করা যাবে।

## প্রধান ফিচারসমূহ
- ইমেইল ও পাসওয়ার্ড দিয়ে অ্যাকাউন্ট তৈরি, লগইন ও পাসওয়ার্ড রিসেট
- গুগল (Google) অ্যাকাউন্ট দিয়ে ১-ক্লিক লগইন
- টেক্সট ও ছবি আপলোডসহ পোস্ট (Firebase Storage প্রোগ্রেস বারসহ)
- পোস্ট সম্পাদনা ও মুছে ফেলা (শুধু পোস্টের মালিকের জন্য)
- রিয়েল-টাইম লাইক, মন্তব্য (কমেন্ট) এবং শেয়ার লিংক কপি
- বিষয় (Category) ফিল্টার, খোঁজ (Search), সর্বশেষ ও জনপ্রিয় সাজানো
- সদস্য তালিকা এবং প্রত্যেকের আলাদা প্রোফাইল ও প্রোফাইল ছবি আপলোড
- সংরক্ষিত পোস্ট (বুকমার্ক) এবং লাইট/ডার্ক মোড

## ফাইল কাঠামো (GitHub Pages-এ সরাসরি চলবে)
- `index.html` — মূল HTML পেজ ও মডালসমূহ
- `style.css` — সম্পূর্ণ রেসপন্সিভ CSS (লাইট ও ডার্ক থিমসহ)
- `app.js` — Firebase Auth, Firestore ও Storage লজিক (CDN ES Modules)
- `storage.rules` — Firebase Storage সিকিউরিটি রুলস
- `firestore.rules` — Cloud Firestore সিকিউরিটি রুলস

## Firebase Console সেটআপ (`arif-66735`)
1. **Authentication → Sign-in method:** `Email/Password` এবং `Google` উভয়ই **Enable** করুন।
2. **Authentication → Settings → Authorized domains:** আপনার GitHub Pages ডোমেইন (যেমন `username.github.io`) যোগ করুন।
3. **Firestore Database:** ডাটাবেস তৈরি করে `firestore.rules` ফাইলের রুলস পেস্ট ও **Publish** করুন।
4. **Storage:** Storage চালু করে `storage.rules` ফাইলের রুলস পেস্ট ও **Publish** করুন।

## GitHub Pages-এ লাইভ করার নিয়ম
1. এই রিপোজিটরিটি GitHub-এ পুশ করুন।
2. GitHub রিপোজিটরির **Settings → Pages**-এ যান।
3. **Source:** `Deploy from a branch`, **Branch:** `main` এবং ফোল্ডার `/ (root)` সিলেক্ট করে **Save** করুন।
4. ১–২ মিনিটের মধ্যে আপনার সাইট লাইভ হয়ে যাবে।
