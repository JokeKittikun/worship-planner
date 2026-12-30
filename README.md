# Worship Planner

เว็บวางแผนทีมนมัสการ: รอบ เพลง ตารางเวที ทีมงาน และงบประมาณ เข้าใช้ด้วยบัญชี Google

| ไฟล์ | หน้าที่ |
|---|---|
| `index.html` `style.css` `app.js` | หน้าเว็บ |
| `backend.js` | ส่วนที่คุยกับ Firebase |
| `config.js` | ค่าของโปรเจกต์ Firebase (ไม่ใช่รหัสลับ) |
| `icons/` `manifest.webmanifest` `logo.svg` | ไอคอน และภาพตอนแชร์ลิงก์ (ถ้าเปลี่ยนที่อยู่เว็บ ให้แก้ `og:image` ใน `index.html`) |
| `firestore.rules` | กฎว่าใครดูและแก้อะไรได้ |
| `tests/` | ชุดทดสอบกฎ |
| `private/` | ข้อมูลจริงของทีม **ห้ามขึ้น GitHub** (กันไว้ใน `.gitignore` แล้ว) |

## ใครทำอะไรได้

| | ดูอย่างเดียว | หัวหน้าทีม | ผู้ดูแล |
|---|---|---|---|
| ดูทุกหน้า | ได้ | ได้ | ได้ |
| แก้เพลง ทีม และเวลาในรอบ | – | รอบของตัวเอง | ทุกรอบ |
| เพิ่ม แก้ ลบนัดหมาย | – | ของรอบตัวเอง | ทั้งหมด |
| เพิ่มเพลงเข้าคลัง | – | ได้ | ได้ |
| แก้หรือลบเพลงในคลัง | – | – | ได้ |
| เพิ่มคนในรายชื่อ | – | ทีมของตัวเอง | ทั้งหมด |
| เพิ่มหรือลบรอบ งบ ตั้งค่าค่าย จัดการผู้ใช้ | – | – | ได้ |

## ตั้งค่า Firebase (ทำครั้งเดียว)

1. เปิด https://console.firebase.google.com แล้วสร้างโปรเจกต์ใหม่ ไม่ต้องเปิด Google Analytics
2. **Authentication** > Get started > Sign-in method > เปิด **Google**
3. **Firestore Database** > Create database > เลือกที่ตั้งสิงคโปร์ `asia-southeast1` > เริ่มแบบ **production mode**
4. **Firestore Database** > แท็บ **Rules** > วางเนื้อหาจาก `firestore.rules` ทับทั้งหมด > Publish
5. **Firestore Database** > แท็บ **Data** > Start collection เพื่อสร้างผู้ดูแลคนแรก
   - Collection ID: `members`
   - Document ID: อีเมล Google ของคุณ **ตัวพิมพ์เล็กทั้งหมด**
   - ช่อง `name` (string): ชื่อที่ใช้เรียก
   - ช่อง `role` (string): `admin`
   - ช่อง `rounds` (array): เว้นว่าง
6. **Project settings** > Your apps > เพิ่ม **Web app** แล้วคัดลอกค่าใน `firebaseConfig` มาใส่ใน `config.js`

## เปิดเว็บ

1. อัปโค้ดขึ้น GitHub แล้วเปิด Settings > Pages > Deploy from a branch > `main` / root
   (แพ็กเกจฟรีใช้ Pages ได้กับ repo แบบเปิดเท่านั้น)
2. กลับไป Firebase > Authentication > Settings > **Authorized domains** > เพิ่ม `ชื่อบัญชี.github.io`
3. เปิดเว็บ เข้าสู่ระบบ แล้วเลือก "นำเข้าไฟล์ข้อมูลเดิม" > `private/seed-2025.json`
4. เมนู บัญชี > จัดการผู้ใช้ > เพิ่มอีเมลของทีม
5. กดชื่อค่ายในหน้าแรก > "เริ่มค่ายใหม่" เพื่อสร้างค่ายถัดไป ค่ายเก่ายังเปิดดูได้

ส่งลิงก์ใน LINE ให้เติม `?openExternalBrowser=1` ท้ายลิงก์ เพื่อให้เปิดใน Safari หรือ Chrome เพราะ Google ไม่ให้เข้าสู่ระบบในแอป LINE

## ทดสอบกฎสิทธิ์

ต้องมี Java ในเครื่อง

```bash
cd tests && npm install && npm test
```
