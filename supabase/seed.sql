insert into public.site_config (id, zalo_phone, hotline_display)
values (1, '0909000111', '0909 000 111')
on conflict (id) do nothing;

insert into public.boxes (
  id, name, tier, tier_label, price, vat, discount, dim, img,
  summary, story, items, tiers, is_active, sort_order
) values
  (
    'AT-01', 'Hộp Sum Vầy 01', 'staff', 'Nhân viên · Không rượu',
    '490.000đ', 'VAT 8%', 'Giảm đến 15%', '30 × 24 × 9 cm', './assets/box-staff.webp',
    'Trà Ô Long Cầu Đất, Hạt điều rang củi, Mứt gừng mật ong, Bánh quy bơ Pháp.',
    'Gọn gàng, ấm áp sắc đỏ hồng và hương trà mứt truyền thống — tối ưu ngân sách tặng toàn thể nhân viên.',
    '[["Trà Ô Long Cầu Đất","100g"],["Hạt điều rang củi","150g"],["Mứt gừng mật ong","150g"],["Bánh quy bơ Pháp","120g"]]'::jsonb,
    '[["20 – 49 hộp","-8%"],["50 – 99 hộp","-12%"],["100+ hộp","-15%"]]'::jsonb,
    true, 10
  ),
  (
    'AT-02', 'Hộp Cúc Vàng 02', 'staff', 'Nhân viên · Không rượu',
    '650.000đ', 'VAT 8%', 'Giảm đến 18%', '34 × 26 × 9.5 cm', './assets/box-staff.webp',
    'Trà Shan Tuyết cổ thụ, Hạnh nhân rang bơ, Macca Đắk Lắk, Nho khô nguyên cành.',
    'Cảm hứng hoa cúc vàng và nông sản tuyển chọn, hộp cứng ép kim kèm túi giấy đồng bộ.',
    '[["Trà Shan Tuyết cổ thụ","100g"],["Hạnh nhân rang bơ","180g"],["Hạt macca Đắk Lắk","180g"],["Nho khô nguyên cành","150g"]]'::jsonb,
    '[["20 – 49 hộp","-10%"],["50 – 99 hộp","-14%"],["100+ hộp","-18%"]]'::jsonb,
    true, 20
  ),
  (
    'AT-03', 'Hộp An Nhiên 03', 'partner', 'Đối tác · Bán chạy',
    '950.000đ', 'VAT 10%', 'Giảm đến 20%', '36 × 36 × 10 cm', './assets/box-partner.webp',
    'Vang đỏ Chile Reserva, Hạt macca nứt vỏ, Hạt dẻ cười Mỹ, Sô-cô-la đen thủ công.',
    'Cân bằng giữa vang đỏ nhập khẩu và đặc sản Việt — mẫu được phòng mua hàng chọn nhiều nhất.',
    '[["Vang đỏ Chile Reserva","750ml"],["Hạt macca nứt vỏ","200g"],["Hạt dẻ cười Mỹ","180g"],["Sô-cô-la đen thủ công","100g"]]'::jsonb,
    '[["20 – 49 hộp","-10%"],["50 – 99 hộp","-15%"],["100+ hộp","-20%"]]'::jsonb,
    true, 30
  ),
  (
    'AT-04', 'Hộp Đoàn Viên 04', 'partner', 'Đối tác · 2 Tầng',
    '1.280.000đ', 'VAT 10%', 'Giảm đến 22%', '38 × 36 × 10.5 cm', './assets/box-partner.webp',
    'Vang đỏ Ý Primitivo, Trà Sen Tây Hồ, Hạt điều vỏ lụa loại 1, Mật ong hoa rừng.',
    'Hộp cứng 2 tầng tông đỏ hồng và chỉ vàng kim, miễn phí ép kim logo doanh nghiệp & thiệp chúc Tết.',
    '[["Vang đỏ Ý Primitivo","750ml"],["Trà Sen Tây Hồ","100g"],["Hạt điều vỏ lụa loại 1","200g"],["Mật ong hoa rừng","250ml"]]'::jsonb,
    '[["20 – 49 hộp","-12%"],["50 – 99 hộp","-18%"],["100+ hộp","-22%"]]'::jsonb,
    true, 40
  ),
  (
    'AT-05', 'Hộp Phú Quý VIP 05', 'vip', 'VIP · Sức khỏe',
    '1.890.000đ', 'VAT 10%', 'Giảm đến 22%', '40 × 38 × 11 cm', './assets/box-vip.webp',
    'Vang Pháp Grand Cru, Đông trùng hạ thảo, Hạt macca & óc chó, Trà Phổ Nhĩ bánh.',
    'Quà biếu sức khỏe sang trọng cho khách hàng trọng điểm và đối tác lâu năm.',
    '[["Vang Pháp Grand Cru","750ml"],["Đông trùng hạ thảo","15g"],["Hạt macca & óc chó","400g"],["Trà Phổ Nhĩ bánh","150g"]]'::jsonb,
    '[["10 – 29 hộp","-10%"],["30 – 59 hộp","-16%"],["60+ hộp","-22%"]]'::jsonb,
    true, 50
  ),
  (
    'AT-06', 'Hộp Gia Bảo Thượng Hạng', 'vip', 'Executive · Hộp Gỗ',
    '2.650.000đ', 'VAT 10%', 'Giảm đến 25%', '42 × 40 × 12 cm', './assets/box-vip.webp',
    'Single Malt Whisky 12YO, Yến sào chưng đường phèn (6 hũ), Trà Ô Long, Hộp gỗ óc chó.',
    'Hộp gỗ óc chó khắc logo đồng, kèm tách trà gốm lam Bát Tràng dành riêng cho Ban Lãnh Đạo.',
    '[["Single Malt Whisky 12YO","700ml"],["Yến sào chưng đường phèn","6 hũ"],["Trà Ô Long thượng hạng","150g"],["Hộp gỗ óc chó & gốm lam","1 bộ"]]'::jsonb,
    '[["10 – 29 hộp","-12%"],["30 – 59 hộp","-18%"],["60+ hộp","-25%"]]'::jsonb,
    true, 60
  )
on conflict (id) do nothing;
