# Thành Phố Ngày Tết

Bản chơi thử game web 3D chủ đề Tết Việt Nam: đi bộ khám phá thành phố ven biển, ghé nhà chúc Tết, trò chuyện với người dân và khám phá đồ vật trong nhà.

## Bản đồ thành phố tự dựng

Mặc định game mở bản đồ thành phố hư cấu tự dựng, nối liền Quảng trường Xuân, Phố Tết, khu dân cư An Bình, khu cao tầng, trung tâm thương mại, công viên, bãi biển và bến cảng. Bản đồ không cần tải mô hình DAE hoặc dữ liệu bản đồ ngoài. Nhà và các điểm chúc Tết vẫn là hư cấu.

Có thể mở mô hình cũ bằng `?source=dae` hoặc dữ liệu OpenStreetMap bằng `?source=osm`. Hai chế độ này vẫn có các hạn chế riêng được mô tả bên dưới.

## Bản đồ Phan Rang–Tháp Chàm (tùy chọn)

### Mô hình DAE — tùy chọn `?source=dae`

Chế độ tùy chọn mở [mô hình DAE](./Thanh_Pho_Ngay_Tet/assets/models/phan-rang.dae) do người dùng cung cấp, chuyển từ mô hình [Saigon 3D City trên 3D Warehouse](https://3dwarehouse.sketchup.com/model/35598de9-1ff4-4f83-a6ce-90f6f06a67da). Không cần kết nối Overpass để mở chế độ này. Tệp khoảng 37,5 MB, có 52.778 tam giác sau chuyển đổi, dùng màu vật liệu và không tham chiếu ảnh ngoài.

[Bộ đọc COLLADA](./Thanh_Pho_Ngay_Tet/src/maps/collada-city.js) chuyển ma trận hàng của COLLADA sang ma trận cột của engine, áp dụng phân cấp, đơn vị đo và trục Z-up của tệp. Giữ **1 đơn vị = 1 mét**, chỉ dịch tâm và mốc độ cao để tính toán; không ép toàn thành phố xuống 500 đơn vị. Kích thước đọc từ DAE khoảng 18,74 × 37,59 km, chênh lệch độ cao 349,64 m. Bản đồ tổng quan giữ tỷ lệ hai trục; bản đồ nhỏ hiển thị vùng khoảng 280 × 210 m quanh nhân vật.

Nhân vật dùng một độ cao chân thống nhất, đi bộ 4,5 m/s, chạy 8 m/s, camera ngoài trời mặc định cách 12 m. Nhảy bằng Space hoặc nút Nhảy, cao khoảng 1,12 m, có trọng lực và chạm đất; không nhảy lần hai khi đang trên không. Mặt đỡ được tìm dưới chân thay vì tự đẩy nhân vật lên mái phía trên. Chặn mặt dốc, mép, tường đứng và vật liệu xanh được nhận diện là nước. Va chạm vẫn gần đúng, không phải mô phỏng vật lý toàn diện. Điểm chúc Tết và nội thất là hư cấu; hình dáng công trình và địa hình gốc chưa được đối chiếu khảo sát thực địa.

Chế độ này hỗ trợ mesh tam giác và biến đổi matrix của tệp được cung cấp, không phải bộ nhập COLLADA tổng quát. Giữ thông tin tác giả và kiểm tra điều kiện sử dụng của nguồn khi phân phối mô hình.

### Dữ liệu OSM — tùy chọn `?source=osm`

Game tải mạng đường, đường sông và bờ biển từ OpenStreetMap qua Overpass, trong vùng 108.93–109.06°Đ, 11.53–11.63°B. Tọa độ được chiếu về mặt phẳng cục bộ với cùng tỷ lệ hai trục: 1 đơn vị game tương ứng khoảng 20 m; phía trên bản đồ là hướng Bắc. Cảnh 3D, bản đồ nhỏ và bản đồ lớn sử dụng chung dữ liệu. Mặt nước chặn di chuyển, còn đường qua sông cho phép đi qua.

Lần đầu cần Internet, có thể mất khoảng 44 giây khi thử hai máy chủ. Dữ liệu tải thành công được lưu trong localStorage để dùng lại khi mở trang, kể cả ngoại tuyến. Nếu không tải được và chưa có dữ liệu lưu, game dừng ở màn hình nạp, **không tự thay bằng map thử nghiệm**. Bạn có thể thử tải lại, nhập tệp bản đồ thật hoặc chủ động chọn chơi demo cũ bằng liên kết ghi rõ không phải Phan Rang.

Có thể nhập tệp `.osm`/`.xml` xuất đầy đủ từ OpenStreetMap, hoặc JSON có `elements` và `geometry` xuất từ Overpass (`out geom;`). Vùng dữ liệu cần bao gồm đường, sông và bờ biển Phan Rang. Tệp được kiểm tra trước khi lưu; JSON GeoJSON không phải định dạng nhập được hỗ trợ. Chức năng tải và dựng đã được kiểm tra bằng dữ liệu mẫu; chưa xác minh trực quan trên bộ dữ liệu Phan Rang thật vì các nguồn tải không truy cập được trong môi trường phát triển.

Đây chưa phải bản sao toàn bộ thành phố: đường và mặt nước theo dữ liệu OSM, nhưng nhà dân trang trí, nhân vật và điểm chúc Tết là hư cấu, không phải địa chỉ thật. Địa danh chỉ xuất hiện khi có tên và tọa độ trong dữ liệu tải về; tháp được dựng cách điệu, không phải mô hình khảo sát. Không có địa hình cao độ hoặc ảnh vệ tinh. Phạm vi không đại diện ranh giới hành chính.

Dữ liệu © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), theo giấy phép ODbL. Mã tích hợp nằm trong [geography.js](./Thanh_Pho_Ngay_Tet/src/maps/geography.js). Để tải lại dữ liệu thay vì dùng bản lưu, xóa khóa `phan-rang-osm-v1` trong DevTools → Application → Local Storage rồi tải lại trang.

## Chạy trên máy

Cần Node.js và npm để sử dụng máy chủ tĩnh trong ví dụ dưới đây. Game không cần cài thư viện hay build.

Từ thư mục gốc repository, chạy:

```powershell
node scripts/serve.cjs
```

Lần đầu chạy, npx cần kết nối Internet để tải http-server. Mở http://localhost:8080 trong trình duyệt hiện đại có bật JavaScript. Dừng máy chủ bằng Ctrl+C.

Không mở trực tiếp trang bằng file:// vì game sử dụng JavaScript ES modules. Có thể dùng một máy chủ HTTP tĩnh khác và trỏ thư mục phục vụ vào `Thanh_Pho_Ngay_Tet`.

## Cách chơi

Đến gần Bà Mai ở phía tây quảng trường, tương tác để chúc Tết rồi chọn vào nhà. Tiếp tục ghé nhà Ông Phúc, Cô Lan và Chú Tuấn theo hướng dẫn trên màn hình. Trong nhà, bạn có thể trò chuyện với chủ nhà, xem đồ vật và đến cửa để trở ra phố.

Ngoài các ngôi nhà, thành phố có Quảng trường Xuân, Phố Tết, khu cao tầng, bãi biển, bến cảng và Công viên Sông Xanh.

| Thao tác | Điều khiển |
| --- | --- |
| Đi bộ | W A S D hoặc phím mũi tên |
| Chạy nhanh ngoài phố | Giữ Shift khi di chuyển |
| Xoay, đổi góc nhìn | Giữ chuột trái hoặc phải rồi kéo |
| Thu phóng | Cuộn chuột |
| Nhảy | Space hoặc nút Nhảy; chạm đất trước khi nhảy tiếp |
| Tương tác | E hoặc nút hành động xuất hiện khi đến gần |
| Mở/đóng bản đồ | M; có thể bấm bản đồ nhỏ để mở |
| Chỉnh giờ và thời tiết | Bấm đồng hồ ở góc trên bên phải |
| Điều khiển cảm ứng | Cần di chuyển, kéo một ngón để xoay, chụm hai ngón để thu phóng |

Tiến độ hiện chỉ nằm trong bộ nhớ của phiên chơi; tải lại trang sẽ bắt đầu lại.

## Công nghệ và cấu trúc

### Bản đồ thu gọn và chạy nhanh

Các dải khoảng trống không có tường được rút còn 15% chiều dài; các dải có tường được giữ nguyên cùng khoảng đệm 4 m. Độ cao không bị thu nhỏ. Đây là bố cục phục vụ gameplay, không còn là bản đồ khoảng cách địa lý chính xác. DAE không có phân loại công trình, nên việc nhận diện dựa trên các mặt tường và không đảm bảo mọi chi tiết kiến trúc đều được nhận diện.

Giữ **Shift** khi di chuyển hoặc bật nút **Chạy nhanh**: tốc độ ngoài trời 24 m/s, trong nhà 8 m/s. Đi bộ vẫn 4,5 m/s trong chế độ mô hình DAE; nhảy bằng **Space**.

HTML, CSS và JavaScript thuần, không dùng framework. Cảnh 3D được dựng bằng mã, có bộ kết xuất WebGL và phương án Canvas 2D dự phòng.

| Tệp | Vai trò |
| --- | --- |
| [index.html](./Thanh_Pho_Ngay_Tet/index.html) | Giao diện tiếng Việt, canvas, hộp thoại và đăng ký service worker |
| [style.css](./Thanh_Pho_Ngay_Tet/styles/style.css) | Bố cục, giao diện và điều chỉnh cho thiết bị di động |
| [game.js](./Thanh_Pho_Ngay_Tet/src/game.js) | Vòng lặp game, điều khiển, tương tác, nhiệm vụ và thời tiết |
| [engine.js](./Thanh_Pho_Ngay_Tet/src/core/engine.js) | Hình học, camera và bộ kết xuất WebGL |
| [software.js](./Thanh_Pho_Ngay_Tet/src/core/software.js) | Bộ kết xuất bằng Canvas 2D |
| [world.js](./Thanh_Pho_Ngay_Tet/src/world.js) | Tạo thành phố, nội thất, nhân vật và dữ liệu nhà đang dùng |
| [data/homes.json](./Thanh_Pho_Ngay_Tet/data/homes.json) | Dữ liệu nhà dạng JSON; hiện logic game dùng dữ liệu trong world.js |
| [data/quests.json](./Thanh_Pho_Ngay_Tet/data/quests.json) | Mô tả nhiệm vụ dạng JSON; hiện logic game dùng chuỗi nhiệm vụ trong game.js |
| [manifest.json](./Thanh_Pho_Ngay_Tet/manifest.json) | Thông tin ứng dụng web và chế độ hiển thị |
| [service-worker.js](./Thanh_Pho_Ngay_Tet/service-worker.js) | Lưu tài nguyên vào cache để hỗ trợ chơi ngoại tuyến |

## Ngoại tuyến và phát triển

Service worker hoạt động trên localhost hoặc HTTPS. Sau lần tải thành công và khi service worker đã kích hoạt, các tài nguyên được lưu trong cache để hỗ trợ mở lại khi mất mạng.

Game đang dùng chiến lược ưu tiên cache. Nếu sửa mã nhưng trình duyệt vẫn hiện bản cũ, mở DevTools → Application → Service Workers để hủy đăng ký và xóa cache của trang trong Cache Storage, sau đó tải lại. Khi phát hành phiên bản mới, đổi tên cache trong service worker để thay thế tài nguyên cũ.

Các tệp văn bản sử dụng UTF-8; trang HTML đã khai báo charset tương ứng. Với Windows PowerShell, đọc tiếng Việt bằng `Get-Content -Encoding UTF8` để tránh hiển thị sai dấu do bảng mã mặc định của terminal.

Repository hiện chưa có cấu hình build hoặc bộ kiểm thử tự động. Khi chỉnh sửa gameplay, nên kiểm tra di chuyển, camera, tương tác, vào/ra nhà, bản đồ, thời tiết và điều khiển cảm ứng trên trình duyệt.
