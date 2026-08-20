🔐 সম্প্রতি দুইটা সিস্টেমের মাঝে একটা secure middleware layer design করছিলাম। কিছু শেখা জিনিস শেয়ার করছি।

মূল নিয়মটা একটাই: App A কখনো App B-এর সাথে সরাসরি কথা বলবে না। প্রতিটা request একটা Gateway দিয়ে যাবে, যেটা সবসময় যাচাই করে।

Request পাশ হওয়ার আগে ৪টা check পার হতে হবে:

1️⃣ Authenticate — JWT verify করা (signature, issuer, audience, expiry)
2️⃣ Authorize — RBAC scope + object-level ownership check। এটাই সবচেয়ে বেশি miss করা হয়, অথচ এটাই আসলে ঠেকায় যে একটা client অন্য client-এর data দেখতে না পারে
3️⃣ Validate — কড়া schema, অপ্রত্যাশিত কোনো field থাকলে reject
4️⃣ Rate limit — database পর্যন্ত পৌঁছানোর আগেই

সবচেয়ে গুরুত্বপূর্ণ শিক্ষা: rate limiting Redis-এ রাখতে হবে, Postgres-এ না।

Brute-force আক্রমণের সময়, DB-backed counter মানে প্রতিটা reject হওয়া request-ও database-কে real I/O কাজ করাচ্ছে — আক্রমণটাই তখন bottleneck হয়ে দাঁড়ায়। এটা Redis-এ সরিয়ে নিলে (in-memory, millisecond-এরও কম সময়ে), আক্রমণ database পর্যন্ত পৌঁছানোর আগেই আটকে যায়। Database শুধু সেই request-গুলোই দেখে যেগুলো ইতিমধ্যে check পাশ করেছে।

কিন্তু rate limiting শুধু দ্রুত, জোরালো আক্রমণ ধরে। একজন ধৈর্যশীল আক্রমণকারী যদি প্রতি ১০ সেকেন্ডে একবার চেষ্টা করে, সেটা এই check-এর নিচ দিয়ে বেরিয়ে যায় — তাই ব্যর্থ চেষ্টার একটা আলাদা audit log রাখা, যেটা দীর্ঘ সময় ধরে (সেকেন্ড না, ঘণ্টার হিসেবে) নজর রাখে, সেটাও ঠিক ততটাই জরুরি।

একই নীতি resilience-এর ক্ষেত্রেও প্রযোজ্য: downstream service বন্ধ হয়ে গেলে, যতটা সম্ভব cache করে রাখা (TTL + write হলে active invalidation সহ), যেটা cache করা যায় না সেটা queue-তে রাখা, আর পুরো সিস্টেমে সমস্যা ছড়িয়ে পড়তে না দিয়ে circuit breaker দিয়ে দ্রুত fail করা।

এর কোনোটাই খুব জটিল কিছু না। এটা শুধু: identity যাচাই → permission যাচাই → shape যাচাই → volume যাচাই → তারপর, এবং শুধু তারপরই, আসল কাজ করা।

#SoftwareEngineering #APIGateway #SystemDesign #Security #BackendDevelopment #NodeJS #Redis