# Express Middleware & Pipeline (`POST /api/previews`)

## Request Pipeline Zanjiri

So‘rov serverga kirib kelganidan javob qaytguncha quyidagi tartibda o‘tadi:

`requestContext -> express.json() -> requireJson -> validatePreview -> Route Handler (res.status(200).json(...))`

1. **`requestContext`** — har bir so‘rovga unikal `X-Request-Id` yaratadi va response headeriga qo‘shadi.
2. **`express.json()`** — kelgan JSON body'ni o‘qib, `req.body` obyektiga aylantiradi.
3. **`requireJson`** — so‘rovning `Content-Type` sarlavhasi `application/json` ekanini tekshiradi (aks holda `415` qaytaradi).
4. **`validatePreview`** — `req.body.title` bo‘sh bo‘lmagan `string` ekanini tekshiradi va tozalangan qiymatni `res.locals.preview` ga saqlaydi (aks holda `422` qaytaradi).
5. **Route Handler** — `res.locals.preview` dagi tayyor ma'lumotni olib, `200 OK` javob qaytaradi.

---

## Savol va Javob

**Savol:** Agar middleware ichida na `next()`, na `res.json()` chaqirilsa nima sodir bo‘ladi?

**Javob:** So‘rov o‘sha middleware ichida to‘xtab qoladi va keyingi middleware yoki asosiy route handlerga o‘tkazilmaydi. Natijada mijoz (brauzer yoki Postman) javob kutib osilib qoladi va ma’lum vaqtdan keyin **request timeout** (kutish vaqti tugashi) xatosi yuz beradi.