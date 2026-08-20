
App A (external application/DGM) কখনো সরাসরি App B (App B)-এর সাথে কথা বলবে না। কারণ App A যদি সরাসরি App B-এ access পায়, তাহলে App B-এর security, validation, permission check — সব কিছু App B-কে নিজেই করতে হবে, এবং যেকোনো একটা ভুল বা ফাঁক থাকলে পুরো সিস্টেম ঝুঁকিতে পড়ে যাবে। তাই মাঝখানে একটা Gateway (middleware) রাখা হচ্ছে, যেটা সব request-কে filter করে, শুধু বৈধ ও অনুমোদিত request-ই App B পর্যন্ত পৌঁছাতে দেবে।

Process Flow — সংক্ষেপে ১২ ধাপ
1. Login — App A তার clientId ও clientSecret দিয়ে Auth Service-এ authenticate করবে।
2. Token পাওয়া — Auth Service একটা signed JWT token দেবে, যেটার মেয়াদ মাত্র ১৫ মিনিট।
3. Token রাখা — App A সেই token শুধু memory-তে রাখবে, disk/localStorage-এ না।
4. Request পাঠানো — App A সেই token দিয়ে App B-এর data চাইবে, কিন্তু request যাবে Gateway-এর কাছে।
5. Token যাচাই — Gateway token-টা signature, মেয়াদ, ইত্যাদি দিয়ে verify করবে।
6. Permission check — এই client আসলে এই কাজ করার অনুমতি (scope/RBAC) রাখে কিনা, এবং শুধু নিজের data access করছে কিনা, তা যাচাই হবে।
7. Input validation — request-এর ভেতরের data ঠিক আছে কিনা, অপ্রয়োজনীয় field আছে কিনা check হবে।
8. Rate limit check — এই client অতিরিক্ত বার request পাঠাচ্ছে কিনা check হবে (এখানেই Redis কাজ করে)।
9. App B-এ পাঠানো — সব check পাশ করলে Gateway নিজের আলাদা credential দিয়ে App B-কে request পাঠাবে (App A-এর token App B কখনো দেখবে না)।
10. Response পরিষ্কার করা — App B থেকে যা আসবে, তার ভেতরের internal/sensitive তথ্য বাদ দিয়ে App A-কে ফেরত পাঠানো হবে।
11. Log রাখা — প্রতিটা request (সফল হোক বা ব্যর্থ) log হয়ে থাকবে, পরে audit করার জন্য।
12. Token শেষ হলে — ১৫ মিনিট পর token expire হয়ে গেলে App A আবার নতুন করে login করবে। 

**এর জন্য নতুন যে Database Table লাগবে**

1. sec_api_client — App A-এর মতো external client-দের registration তথ্য (clientId, secret)
2. sec_client_token — কোন token কার নামে ইস্যু হয়েছে, revoke করা লাগলে চেক করার জন্য
3. sec_token_error_log — ভুল login/token চেষ্টার record
4. gateway_request_log — প্রতিটা request-এর audit trail
5. sec_rate_limit_counter — এটা লাগবে না, কারণ Redis ব্যবহার করলে এই table-এর দরকার নেই

** Redis কেন লাগবে (এবং কেন লাগবে না DB দিয়ে)**
Rate limiting মানে হলো — একজন client কতবার request পাঠাতে পারবে, তার হিসাব রাখা। এই হিসাব যদি সরাসরি Postgres database-এ রাখা হয়, তাহলে প্রতিটা request (এমনকি যেগুলো reject হবে) ডাটাবেসে গিয়ে read+write করবে। Brute-force attack-এর সময় (সেকেন্ডে শত শত ভুয়া request) এই কাজ ডাটাবেসকে অতিরিক্ত চাপে ফেলে দেবে, এবং তখন real user-দের request-ও ধীর হয়ে যেতে পারে।
Redis হলো memory-based একটা দ্রুত system, যেটা এই গণনার কাজ ডাটাবেসের বাইরে, খুবই দ্রুত (millisecond-এর কমে) করে ফেলে। ফলে attack traffic ডাটাবেস পর্যন্ত পৌঁছানোর আগেই আটকে যায় — ডাটাবেস পুরোপুরি নিরাপদ ও চাপমুক্ত থাকে।
তবে Redis শুধু দ্রুত/জোরে আক্রমণ ঠেকায়। কেউ যদি খুবই ধীরে (১০ সেকেন্ডে একবার) চেষ্টা করে, Redis সেটা ধরতে পারবে না — সেজন্যই sec_token_error_log table-টা লাগবে, যেখানে প্রতিটা ব্যর্থ চেষ্টা স্থায়ীভাবে রেকর্ড হবে, পরে বিশ্লেষণ করে বোঝা যাবে কেউ ধীরে ধীরে বারবার চেষ্টা করছে কিনা।

সংক্ষেপে: Redis = দ্রুত আক্রমণ ঠেকানোর গার্ড। sec_token_error_log = ধীর আক্রমণ ধরার স্থায়ী খাতা। দুটোই দরকার, কারণ তারা আলাদা ধরনের সমস্যা ধরে।
