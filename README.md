# HeartMuze • ₹200
इस पूरे फ़ोल्डर को private रखें। सिर्फ HTML अपलोड करने पर पेमेंट बंद रहेगा। public/index.html में Mumbai Rider का पुराना लिंक, डिनो और दोनों आवाज़ें शामिल हैं।

1. Razorpay Dashboard में अपना merchant account activate करें। पहले Test Mode की API keys बनाएँ। Automatic capture चालू रखें। रकम आपके gateway के settlement account में जाएगी। पहले वाली personal UPI ID पर अलग से भेजे रुपये इस checkout में नहीं गिने जाएँगे।
2. पूरे प्रोजेक्ट को private Git repository की root में रखें। Render पर Blueprint में render.yaml इस्तेमाल करें या Node web service पर build command `node test.mjs` और start command `node server.mjs` दें। HTTPS और original Host header ज़रूरी हैं। Node 22 में कोई npm dependencies नहीं हैं।
3. Hosting के Environment में RAZORPAY_KEY_ID और RAZORPAY_KEY_SECRET डालें। इन्हें HTML, Git या चैट में न डालें। HEARTMUZE_URL में नीचे वाला पूरा लिंक रखें। इसे HTML में न डालें।

https://drive.google.com/file/d/1U0n9t3BNb7ZqG-1D_Q6jOyb59jK4dAKo/view?usp=drive_link

4. अलग signed-out browser में जाँचें कि खरीदार को Drive download की अनुमति है। Shared link आगे भेजा जा सकता है। प्रति ग्राहक access control के लिए private storage और expiring URLs की ज़रूरत होगी।
5. Test keys से hosted साइट पर payment और cancellation आज़माएँ। Test mode में पुष्टि दिखेगी पर असली फ़ाइल नहीं खुलेगी। Merchant approval, सही business policies, support और domain setup के बाद दोनों keys Live mode की लगाएँ और redeploy करें। Google Drive लिंक केवल असली captured ₹200 INR payment पर मिलेगा।
6. Checkout callback के बाद server signature और Razorpay Payments API जाँचता है। Delay पर लगभग 72 सेकंड तक polling होती है। Recheck payment में server signed cookie से उसी order के payments जाँचता है। सात दिन तक उसी browser में सबसे हाल का order वापस मिल सकता है। Cookies हटाने या नया order शुरू करने पर पुराना order उस browser में recover नहीं होगा। किसी ने भुगतान कर दिया हो तो नया order न बनाएँ। Support के लिए payment ID रखें। कोई background email या webhook नहीं है।
7. Local test के लिए node test.mjs चलाएँ। node server.mjs के बाद http://localhost:3000 खोलें। keys के बिना checkout disabled रहता है। Production पर HTTPS और edge rate limiting रखें।

## UPI विकल्प
Android पर तीन बटन चुने हुए ऐप का package Razorpay Checkout को देते हैं। Razorpay में UPI Intent और QR की उपलब्धता merchant account में जाँचें। ऐप के लिए अगला टैप लग सकता है। दूसरे डिवाइस पर उपलब्ध UPI विकल्प या QR दिखेंगे। कोई wallet balance सीधे नहीं काटा जाता। Live करने से पहले तीनों ऐप में अपने hosted domain से test करें। node upi-test.mjs से checkout settings जाँचें।

The readable version is public/index.html with the adjacent JS, CSS and PNG files. original/index.html is the self-contained frontend. Copy it over public/index.html if you prefer one file. Both require server.mjs for payments.
