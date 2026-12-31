# PianoforHLC

Phần mềm dạy piano và guitar tiếng Việt chạy trong trình duyệt, không cần máy chủ. Màn hình đầu cho chọn loại đàn.

- **Lộ trình**: 7 chương, 29 bài, từ tư thế ngồi tới Menuet Sol trưởng và Für Elise.
- **Bản nhạc**: bài có sẵn và bài bạn tải lên. Bản nhạc ở trên, nốt rơi ở giữa, bàn phím ở dưới (tối đa 88 phím). Tay phải xanh lá, tay trái xanh dương, có số ngón tay.
- **Ba chế độ**: Nghe mẫu, Chờ bấm đúng, Theo nhịp (có chấm điểm và nhận xét). Thanh "Đoạn" chia bài thành từng bốn ô nhịp và dẫn qua từng bước.
- **Bốn cách bấm phím**: chạm màn hình hoặc chuột, bàn phím máy tính, đàn điện qua MIDI, đàn cơ qua micro.

### Guitar

- **Lộ trình**: 5 chương, 19 bài, từ cầm đàn, lên dây, đọc tab tới đệm hát, điệu valse, rải ngón và hợp âm chặn.
- **Màn tập**: tab chạy ngang ở trên, cần đàn chỉ chỗ bấm và số ngón ở dưới. Có Nghe mẫu, Chờ gảy đúng, Theo nhịp.
- **Máy lên dây** và 16 hợp âm. Nghe đàn thật qua micro, hoặc chạm và vuốt trên màn hình.
- Mã nằm trong các tệp `js/g-*.js`; bài hát và hợp âm trong `js/g-data.js`, giáo trình trong `js/g-lessons.js`.
- Tiếng đàn: [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments), CC BY 3.0, đã cắt ngắn và nén lại.
- Micro không phân biệt chắc chắn hai hợp âm có nhiều nốt chung và chưa chỉ ra dây bấm hỏng.

## Chạy thử trên máy

Bấm đúp `PianoforHLC.html` nếu bạn nhận bản một tệp. Với mã nguồn, cần một máy chủ tĩnh vì trình duyệt chặn module mở trực tiếp từ ổ đĩa:

```
npm start        # rồi mở http://localhost:8080
```

## Học theo YouTube và chép nốt từ âm thanh

- Dán link vào mục Bản nhạc (piano) hoặc Bài hát (guitar) để xem video trong trình phát nhúng chính thức, giảm tốc độ và lặp một đoạn, ngay trên phím đàn hoặc cần đàn.
- [Chính sách của YouTube](https://developers.google.com/youtube/terms/developer-policies) không cho ứng dụng tải hoặc tách tiếng khỏi video, nên phần mềm không tự lấy nốt từ link.
- Bài tập từng nốt lấy từ MusicXML, MIDI hoặc tệp âm thanh người dùng có quyền dùng. Âm thanh được [Basic Pitch](https://github.com/spotify/basic-pitch-ts) (Spotify, Apache 2.0) xử lý ngay trên máy, không gửi đi đâu.
- Kết quả tốt với bản thu một cây đàn. Bản có trống, giọng hát hoặc nhiều nhạc cụ sẽ sai nhiều.
- `vendor/basic-pitch/kit.js` đóng gói từ `kit.src.js` bằng esbuild, cùng tfjs 3.21 và bộ chạy WebAssembly.

## Đưa lên GitHub Pages

1. Đẩy toàn bộ thư mục này lên nhánh `main`.
2. Vào **Settings → Pages → Build and deployment → Source**, chọn **GitHub Actions**. Với tài khoản GitHub miễn phí, kho phải để công khai (public).
3. Vào thẻ **Actions**, chạy lại quy trình nếu lần đầu báo lỗi do chưa bật Pages.

## Thêm bản nhạc

| Định dạng | Cách thêm | Độ chính xác |
|---|---|---|
| MusicXML (`.musicxml`, `.xml`, `.mxl`) | Tải lên trong mục Bản nhạc | Đúng nguyên bản |
| MIDI (`.mid`) | Tải lên trong mục Bản nhạc | Nốt đúng; khuông nhạc, chia tay và tiết tấu do phần mềm suy ra |
| PDF, PNG, JPG, TIFF | Chép vào thư mục `scores/` của kho GitHub | Tùy độ nét, cần nghe và đối chiếu lại |

Tệp PDF hoặc ảnh trong `scores/` được GitHub Actions nhận dạng bằng [Audiveris](https://github.com/Audiveris/audiveris), lưu thành `.mxl` cạnh tệp gốc và hiện trong mục "Bản nhạc trong kho GitHub". Bản quét nên từ 300 dpi. Sửa lỗi nhận dạng bằng cách mở `.mxl` trong MuseScore rồi lưu đè.

Kho công khai thì ai cũng xem được tệp trong `scores/`. Đừng đưa bản nhạc còn bản quyền lên đó; hãy tải lên trong phần mềm, tệp chỉ nằm trên máy bạn.

## Cấu trúc mã

| Tệp | Việc |
|---|---|
| `js/score.js` | Đọc MusicXML, MXL, MIDI; ký hiệu gọn cho bài soạn sẵn; xếp ngón tự động |
| `js/player.js` | Màn hình tập: đồng bộ, chấm điểm, luyện từng đoạn, vẽ nốt rơi |
| `js/sheet.js` | Khuông nhạc, vệt sáng, tô màu nốt |
| `js/keyboard.js`, `js/input.js`, `js/detect.js` | Bàn phím; MIDI và micro; nhận nốt từ âm thanh |
| `js/audio.js` | Tiếng đàn và máy gõ nhịp |
| `js/lessons.js`, `js/songs.js` | Giáo trình và bài nhạc |
| `js/app.js`, `js/store.js` | Các trang; lưu tiến độ trong trình duyệt |
| `tools/convert.mjs` | Nhận dạng PDF và lập danh sách bản nhạc |
| `tools/build-single.mjs` | Gộp thành một tệp HTML (`npm install` rồi `npm run build:single`) |

`npm test` kiểm tra dữ liệu bài nhạc và giáo trình.

## Giới hạn hiện tại

- Dấu nhắc lại được tập một lượt theo thứ tự in trên giấy; nốt hoa mỹ không chấm điểm; chưa chấm độ dài giữ phím.
- Hỗ trợ pedal vang (CC 64) khi nối đàn điện MIDI.
- Số ngón tay tự động là gợi ý. Nếu bản nhạc ghi sẵn số ngón thì phần mềm dùng số đó.
- Micro chỉ kiểm tra nốt đang chờ, nên không phát hiện nốt bấm thừa.
- Safari trên iPhone và iPad chưa hỗ trợ đàn MIDI.

## Bản quyền thành phần

Thư viện: OpenSheetMusicDisplay (BSD-3), @tonejs/midi (MIT), fflate (MIT). Tiếng đàn: Salamander Grand Piano V3, Alexander Holm (CC BY 3.0). Chi tiết trong `vendor/LICENSES.txt`.
