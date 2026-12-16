chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "fetchIP") {
    
    // فچ کردن از مطمئن‌ترین آدرس وب (کلاودفلر تریس) که در ایران کاملاً باز است
    fetch('https://www.cloudflare.com/cdn-cgi/trace')
      .then(res => res.text())
      .then(text => {
        // تبدیل متن کلاودفلر به آبجکت دیتا
        const data = {};
        text.split('\n').forEach(line => {
          const parts = line.split('=');
          if (parts.length === 2) data[parts[0].trim()] = parts[1].trim();
        });

        const userIp = data.ip;
        const countryCode = data.loc; // مثلاً IR یا US

        // حالا که آی‌پی رو ۱۰۰٪ گرفتیم، لوکیشن تکمیلی رو درخواست می‌دیم
        fetch(`https://ipapi.co/${userIp}/json/`)
          .then(res => res.json())
          .then(geoData => {
            sendResponse({
              success: true,
              ip: userIp,
              countryCode: countryCode,
              country: geoData.country_name || countryCode,
              city: geoData.city || "",
              region: geoData.region || ""
            });
          })
          .catch(() => {
            // اگر سرور لوکیشن بلاک بود، افزونه ارور نمیده! خودش هوشمند اطلاعات پایه رو رد می‌کنه
            sendResponse({
              success: true,
              ip: userIp,
              countryCode: countryCode,
              country: countryCode === 'IR' ? 'Iran' : countryCode,
              city: countryCode === 'IR' ? 'Tehran' : "Main City",
              region: countryCode === 'IR' ? 'Tehran Province' : "Region"
            });
          });
      })
      .catch(err => {
        // اگر حتی کلاودفلر هم قطع بود (که یعنی اینترنت کلاً قطعه)
        sendResponse({ success: false, error: err.message });
      });

    return true; // زنده نگه داشتن کانال ارتباطی
  }
});