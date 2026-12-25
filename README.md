# CarCare Pro 🚗✨

**CarCare Pro** คือเว็บแอปพลิเคชันสำหรับ **เจ้าของรถยนต์ส่วนบุคคล** เพื่อช่วยดูแลและติดตามทุกเรื่องสำคัญของรถไว้ในที่เดียว ไม่ว่าจะเป็นประวัติการซ่อมบำรุง บันทึกค่าน้ำมัน ตารางนัดหมาย เอกสารประจำรถ (Glovebox) และการแจ้งเตือนภาษี/ประกันภัยใกล้หมดอายุ

**CarCare Pro** is a personal vehicle care and maintenance web app designed to help car owners track repair history, fuel logs, service appointments, digital glovebox documents, and tax/insurance expiry alerts in one clean interface.

---

## ✨ ฟีเจอร์หลัก (Features)

- **🔐 ระบบยืนยันตัวตน + ล็อก PIN 6 หลัก:** รองรับ Email/Password, Google OAuth, รีเซ็ตรหัสผ่าน และรหัส PIN 6 หลักแบบ Salted SHA-256 (`v2:`)
- **📊 แดชบอร์ดภาพรวม:** สรุปจำนวนรถ ค่าซ่อมรวม นัดหมายที่กำลังจะถึง รายการซ่อมล่าสุด และแบนเนอร์แจ้งเตือนภาษี/พ.ร.บ./ประกันภัยที่ใกล้หมดอายุ (ภายใน 30 วัน)
- **🚘 รถของฉัน (My Garage):** เพิ่ม/แก้ไข/ลบข้อมูลรถ อัปโหลดรูป (บีบอัดอัตโนมัติ) กรองตามสถานะ (`ปกติ` / `ควรเช็กระยะ` / `กำลังซ่อม`)
- **📋 รายละเอียดรถยนต์แบบครบวงจร:**
  - ประวัติซ่อมและนัดหมายของรถคันนั้น
  - บันทึกการเติมน้ำมัน พร้อมคำนวณ **กม./ลิตร** และ **บาท/กม.** อัตโนมัติ
  - เก๊ะเอกสารดิจิทัล (Glovebox) เก็บสำเนาเล่มทะเบียน กรมธรรม์ พ.ร.บ. และใบเสร็จ
  - จัดการวันหมดอายุภาษี/ประกันภัย
- **🛠️ บันทึกการซ่อม & ส่งออก CSV:** แบ่ง 12 หมวดหมู่ แนบรูปใบเสร็จ กรองตามรถ/หมวดหมู่ ค้นหา และส่งออกไฟล์ CSV (รองรับภาษาไทยใน Excel)
- **📅 ตารางนัดหมาย:** ปฏิทินรายเดือน คลิกเลือกวันเพื่อดูหรือเพิ่มนัดหมาย และกดปิดงานได้ในคลิกเดียว
- **📈 สถิติและวิเคราะห์:** กราฟแท่งเปรียบเทียบค่าใช้จ่ายรายเดือน (YoY), กราฟวงกลม (SVG Donut) สัดส่วนตามหมวดหมู่ และสรุปค่าใช้จ่ายแยกตามรถ
- **🔔 การแจ้งเตือนแบบเรียลไทม์:** ซิงก์ผ่าน Supabase Realtime พร้อม Badge บน Sidebar และ Header
- **📱 Responsive & PWA:** รองรับมือถือด้วย Bottom Navigation Bar, โหมดมืด/สว่าง (Light/Dark Mode) และตั้งค่า PWA พร้อมติดตั้ง

---

## 🛠️ Tech Stack

- **Frontend:** React 19, TypeScript, Vite 7
- **Styling & Icons:** Tailwind CSS v4, Lucide React, Prompt & Plus Jakarta Sans fonts
- **Routing & State:** React Router v7, TanStack Query v5, Zustand
- **Backend & Storage:** Supabase (PostgreSQL, Auth, Realtime, Storage)
- **Utilities:** `date-fns`, `browser-image-compression`, `react-hot-toast`, `vite-plugin-pwa`

---

## 🗄️ Supabase Schema & Storage

**Tables (`public`):**
- `profiles` — ข้อมูลผู้ใช้, `pin_hash`, รูปโปรไฟล์, `role`, `updated_at`
- `cars` — ข้อมูลรถ, เลขไมล์, รูปภาพ, วันหมดอายุภาษี/ประกัน
- `repairs` — ประวัติซ่อม (`category`, `shop_name`, `mileage`, `cost`, `status`, `receipt_url`)
- `appointments` — นัดหมายเข้าศูนย์และตรวจเช็ก
- `fuel_logs` — บันทึกการเติมน้ำมัน
- `car_documents` — เอกสารประจำรถ (Glovebox)
- `notifications` — การแจ้งเตือนแบบเรียลไทม์

**Storage Buckets:** `avatars`, `car-images`, `receipts`, `car-documents`

---

## 🚀 การติดตั้งและใช้งาน (Getting Started)

1. ติดตั้งแพ็กเกจ:
   ```bash
   npm install
   ```
2. คัดลอกไฟล์ `.env.example` เป็น `.env` แล้วใส่ค่าจากโปรเจค Supabase ของคุณ:
   ```env
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_publishable_or_anon_key
   ```
3. รันโหมดพัฒนา:
   ```bash
   npm run dev
   ```

### Scripts

| คำสั่ง | รายละเอียด |
| --- | --- |
| `npm run dev` | เปิด Vite dev server |
| `npm run build` | ตรวจสอบ TypeScript และ build production ลง `dist/` |
| `npm run lint` | ตรวจสอบโค้ดด้วย ESLint |
| `npm run preview` | พรีวิวไฟล์ build production |
