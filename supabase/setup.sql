-- ============================================================================
-- AL-YAQEEN CAR TRADING — Full Supabase Setup (Tables, RLS, Indexes & Seed)
-- Run this once in your new Supabase Project -> SQL Editor
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.al_yaqeen_cars (
  id text PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  brand text NOT NULL,
  brand_en text NOT NULL,
  model text NOT NULL,
  model_ar text NOT NULL,
  year integer NOT NULL DEFAULT 2026,
  category text NOT NULL,
  starting_price numeric(12, 2) NOT NULL CHECK (starting_price > 0),
  currency text NOT NULL DEFAULT 'دولار',
  warranty text NOT NULL,
  badge text NOT NULL,
  trims jsonb NOT NULL DEFAULT '[]'::jsonb,
  colors jsonb NOT NULL DEFAULT '[]'::jsonb,
  specs jsonb NOT NULL DEFAULT '{}'::jsonb,
  comparison_rows jsonb,
  gallery jsonb,
  brochure_url text,
  is_featured boolean NOT NULL DEFAULT false,
  is_visible boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS al_yaqeen_cars_visible_sort_idx
  ON public.al_yaqeen_cars (is_visible, sort_order, created_at DESC);

CREATE TABLE IF NOT EXISTS public.al_yaqeen_settings (
  id text PRIMARY KEY DEFAULT 'default',
  config jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.al_yaqeen_offers (
  id text PRIMARY KEY,
  title text NOT NULL,
  description text NOT NULL,
  badge_label text NOT NULL,
  status text NOT NULL,
  target_note text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS al_yaqeen_offers_status_idx
  ON public.al_yaqeen_offers (status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.al_yaqeen_quotes (
  id text PRIMARY KEY,
  customer_name text NOT NULL,
  customer_phone text,
  car_name text NOT NULL,
  car_id text,
  color_and_trim text NOT NULL,
  price numeric(12, 2),
  currency text,
  status text NOT NULL DEFAULT 'جديد',
  source text NOT NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS al_yaqeen_quotes_status_created_idx
  ON public.al_yaqeen_quotes (status, created_at DESC);

-- Explicit Data API role grants
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.al_yaqeen_cars, public.al_yaqeen_settings, public.al_yaqeen_offers TO anon;
GRANT INSERT ON public.al_yaqeen_quotes TO anon;
GRANT ALL ON public.al_yaqeen_cars, public.al_yaqeen_settings, public.al_yaqeen_offers, public.al_yaqeen_quotes TO authenticated;

-- Enable RLS on all tables
ALTER TABLE public.al_yaqeen_cars ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.al_yaqeen_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.al_yaqeen_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.al_yaqeen_quotes ENABLE ROW LEVEL SECURITY;

-- Strict admin claim check (users cannot self-modify app_metadata)
CREATE OR REPLACE FUNCTION public.al_yaqeen_is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT coalesce((select auth.jwt()) -> 'app_metadata' ->> 'role', '') = 'admin';
$$;

-- Public read policies (anon + authenticated)
CREATE POLICY "al_yaqeen_cars_public_read"
  ON public.al_yaqeen_cars FOR SELECT TO anon, authenticated
  USING (is_visible = true OR (select public.al_yaqeen_is_admin()));

CREATE POLICY "al_yaqeen_settings_public_read"
  ON public.al_yaqeen_settings FOR SELECT TO anon, authenticated
  USING (id = 'default');

CREATE POLICY "al_yaqeen_offers_public_read"
  ON public.al_yaqeen_offers FOR SELECT TO anon, authenticated
  USING (status = 'نشط' OR (select public.al_yaqeen_is_admin()));

-- Public quote submission (WhatsApp inquiry logging, constrained to 'جديد')
CREATE POLICY "al_yaqeen_quotes_public_insert"
  ON public.al_yaqeen_quotes FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'جديد'
    AND char_length(trim(customer_name)) BETWEEN 1 AND 120
    AND char_length(trim(car_name)) BETWEEN 1 AND 160
    AND char_length(trim(color_and_trim)) BETWEEN 1 AND 160
    AND char_length(trim(source)) BETWEEN 1 AND 80
    AND (customer_phone IS NULL OR char_length(customer_phone) <= 40)
    AND (notes IS NULL OR char_length(notes) <= 1000)
  );

-- Admin-only full management policies
CREATE POLICY "al_yaqeen_cars_admin_insert"
  ON public.al_yaqeen_cars FOR INSERT TO authenticated
  WITH CHECK ((select public.al_yaqeen_is_admin()));

CREATE POLICY "al_yaqeen_cars_admin_update"
  ON public.al_yaqeen_cars FOR UPDATE TO authenticated
  USING ((select public.al_yaqeen_is_admin()))
  WITH CHECK ((select public.al_yaqeen_is_admin()));

CREATE POLICY "al_yaqeen_cars_admin_delete"
  ON public.al_yaqeen_cars FOR DELETE TO authenticated
  USING ((select public.al_yaqeen_is_admin()));

CREATE POLICY "al_yaqeen_settings_admin_insert"
  ON public.al_yaqeen_settings FOR INSERT TO authenticated
  WITH CHECK ((select public.al_yaqeen_is_admin()));

CREATE POLICY "al_yaqeen_settings_admin_update"
  ON public.al_yaqeen_settings FOR UPDATE TO authenticated
  USING ((select public.al_yaqeen_is_admin()))
  WITH CHECK ((select public.al_yaqeen_is_admin()));

CREATE POLICY "al_yaqeen_offers_admin_insert"
  ON public.al_yaqeen_offers FOR INSERT TO authenticated
  WITH CHECK ((select public.al_yaqeen_is_admin()));

CREATE POLICY "al_yaqeen_offers_admin_update"
  ON public.al_yaqeen_offers FOR UPDATE TO authenticated
  USING ((select public.al_yaqeen_is_admin()))
  WITH CHECK ((select public.al_yaqeen_is_admin()));

CREATE POLICY "al_yaqeen_offers_admin_delete"
  ON public.al_yaqeen_offers FOR DELETE TO authenticated
  USING ((select public.al_yaqeen_is_admin()));

CREATE POLICY "al_yaqeen_quotes_admin_select"
  ON public.al_yaqeen_quotes FOR SELECT TO authenticated
  USING ((select public.al_yaqeen_is_admin()));

CREATE POLICY "al_yaqeen_quotes_admin_update"
  ON public.al_yaqeen_quotes FOR UPDATE TO authenticated
  USING ((select public.al_yaqeen_is_admin()))
  WITH CHECK ((select public.al_yaqeen_is_admin()));

CREATE POLICY "al_yaqeen_quotes_admin_delete"
  ON public.al_yaqeen_quotes FOR DELETE TO authenticated
  USING ((select public.al_yaqeen_is_admin()));

-- ============================================================================
-- Initial Seed Data
-- ============================================================================
INSERT INTO public.al_yaqeen_cars (id, slug, brand, brand_en, model, model_ar, year, category, starting_price, currency, warranty, badge, trims, colors, specs, comparison_rows, gallery, brochure_url, is_featured, is_visible, sort_order) VALUES
('car-jetour-t2-2026', 'jetour-t2-4wd-2026', 'جيتور', 'JETOUR', 'T2 4WD', 'جيتور T2 الدفع الرباعي', 2026, 'SUV', 32500, 'دولار', 'ضمان 5 سنوات أو 150,000 كم', 'الأكثر طلباً', '[{"name":"ستاندر","price":32500,"features":["محرك 2.0 لتر تيربو بقوة 254 حصان","شاشة وسطية ذكية قياس 15.6 بوصة بمعالج Snapdragon 8155","كاميرات محيطية 540 درجة مع هيكل شفاف أسفل السيارة","مقاعد جلد فاخرة مع تحكم كهربائي وتبريد أمامي"]},{"name":"نص فل","price":35500,"features":["نظام دفع رباعي ذكي XWD بـ 7 وضعيات قيادة للطرق الوعرة","سقف بانورامي واسع وإضاءة محيطية متعددة الألوان","نظام صوتي Sony بـ 12 سماعة عالية النقاء","مقود رياضي وجنوط ألمنيوم مقاس 20 إنش"]},{"name":"فل كامل","price":38900,"features":["باقة الطرق الوعرة الكاملة مع قفل دفرنس إلكتروني","رادار تفاعلي ومساعد البقاء في المسار ونقط عمياء","مقاعد بتدفئة وتبريد وذاكرة للسائق + باب خلفي كهربائي","حماية سفلية معدنية وأنظمة خوض المياه والمرتفعات"]}]'::jsonb, '[{"name":"رملي صحراوي","hex":"#C2A46F","image":"/images/cars/jetour-t2.jpg"},{"name":"رمادي مطفي","hex":"#4B5563","image":"/images/cars/jetour-t2-dark.jpg"},{"name":"أبيض باندا","hex":"#F8FAFC","image":"/images/cars/jetour-t2-white.jpg"}]'::jsonb, '{"engine":"2.0L TGDI Turbo","horsepower":"254 حصان","transmission":"أوتوماتيك 7 سرعات DCT","fuel":"بنزين","driveType":"دفع رباعي ذكي XWD"}'::jsonb, '[{"label":"المحرك والقوة","values":["2.0T (254 حصان)","2.0T (254 حصان)","2.0T (254 حصان)"]},{"label":"نظام الدفع","values":["رباعي أوتوماتيك","XWD ذكي (7 وضعيات)","XWD + قفل دفرنس إلكتروني"]},{"label":"الشاشة الوسطية","values":["15.6 بوصة Snapdragon","15.6 بوصة Snapdragon","15.6 بوصة Snapdragon"]},{"label":"كاميرات محيطية 540°","values":[true,true,true]},{"label":"سقف بانورامي زجاجي","values":[false,true,true]},{"label":"النظام الصوتي","values":["8 سماعات قياسية","Sony 12 سماعة","Sony 12 سماعة"]},{"label":"الجنوط والإطارات","values":["19 إنش ألمنيوم","20 إنش ألمنيوم","20 إنش للطرق الوعرة"]},{"label":"تبريد وتدفئة المقاعد","values":["تبريد أمامي فقط","تبريد + تحكم كهربائي","تبريد + تدفئة + ذاكرة"]},{"label":"رادار تفاعلي ونقط عمياء","values":[false,false,true]},{"label":"باب صندوق كهربائي","values":[false,false,true]},{"label":"حماية سفلية معدنية","values":[false,false,true]}]'::jsonb, NULL, '/brochures/jetour-t2-2026.pdf', true, true, 0),
('car-geely-monjaro-2026', 'geely-monjaro-awd-2026', 'جيلي', 'GEELY', 'MONJARO', 'جيلي مونجارو الفاخرة', 2026, 'Luxury', 34800, 'دولار', 'ضمان 5 سنوات أو 150,000 كم', 'موديل 2026', '[{"name":"ستاندر","price":34800,"features":["منصة CMA الهندسية المطورة بالتعاون مع فولفو","شاشات ثلاثية بانورامية على امتداد لوحة القيادة","سقف بانورامي زجاجي وتكييف ثلاثي المناطق","دخول وتشغيل ذكي مع تشغيل المحرك عن بعد"]},{"name":"نص فل","price":37500,"features":["نظام صوتي Bose بـ 10 سماعات مع إلغاء الضوضاء النشط","شاشة عرض أمامية على الزجاج الأمامي HUD","مقاعد جلد فاخرة بتهوية وتدفئة وذاكرة للسائق","إضاءة ماتريكس LED ذكية مع جنوط 20 إنش"]},{"name":"فل كامل","price":40900,"features":["مقاعد تنفيذية بتدليك وتبريد فائق مع مقصورة ألكانتارا","نظام قيادة شبه ذاتية ومثبت سرعة متكيف L2+","ركن آلي ذاتي كامل وكاميرات 360 ثلاثية الأبعاد","حزمة أمان متكاملة بـ 6 وسائد هوائية وحساسات شاملة"]}]'::jsonb, '[{"name":"أبيض لؤلؤي","hex":"#F8FAFC","image":"/images/cars/geely-monjaro.jpg"},{"name":"أخضر زمردي","hex":"#173432","image":"/images/cars/geely-monjaro.jpg"},{"name":"رمادي تيتانيوم","hex":"#64748B","image":"/images/cars/geely-monjaro.jpg"}]'::jsonb, '{"engine":"2.0L Turbo (CMA)","horsepower":"235 حصان","transmission":"أوتوماتيك 8 سرعات Aisin","fuel":"بنزين","driveType":"دفع رباعي AWD"}'::jsonb, '[{"label":"المحرك وناقل الحركة","values":["2.0T / 8 سرعات","2.0T / 8 سرعات","2.0T / 8 سرعات"]},{"label":"نظام الدفع","values":["رباعي ذكي AWD","رباعي ذكي AWD","رباعي ذكي AWD"]},{"label":"الشاشات البانورامية","values":["ثلاثية متصلة","ثلاثية + HUD أمامي","ثلاثية + HUD متطور"]},{"label":"سقف بانورامي زجاجي","values":[true,true,true]},{"label":"النظام الصوتي","values":["8 سماعات","Bose 10 سماعات","Bose + عزل نشط"]},{"label":"تجهيز المقاعد","values":["جلد بتحكم كهربائي","تبريد وتدفئة + ذاكرة","ألكانتارا + تدليك وتبريد"]},{"label":"الجنوط","values":["19 إنش","20 إنش","20 إنش رياضية"]},{"label":"إضاءة Matrix LED","values":[false,true,true]},{"label":"قيادة شبه ذاتية L2+","values":[false,false,true]},{"label":"ركن آلي ذاتي كامل","values":[false,false,true]}]'::jsonb, NULL, '/brochures/geely-monjaro-2026.pdf', true, true, 1),
('car-changan-unik-2026', 'changan-uni-k-2026', 'شانجان', 'CHANGAN', 'UNI-K', 'شانجان UNI-K الرياضية', 2026, 'Coupe', 29500, 'دولار', 'ضمان 5 سنوات أو 150,000 كم', 'وصل حديثاً', '[{"name":"ستاندر","price":29500,"features":["شبك أمامي مستقبلي بلا حدود ومقابض أبواب مخفية","نظام صوتي Sony بـ 14 سماعة مدمجة في مسند الرأس","شاشة عدادات ثلاثية وشاشة لمس وسطية 12.3 بوصة","نظام كاميرات 360 وتسجيل فيديو للرحلة DVR"]},{"name":"نص فل","price":32200,"features":["مقاعد جلد نابا بتبريد وتدفئة أمامية","رادار أمامي وخلفي ونظام التحذير من الاصطدام","سقف بانورامي عملاق وباب صندوق كهربائي ذكي","جنوط رياضية مقاس 21 إنش"]},{"name":"فل كامل","price":35000,"features":["دفع رباعي ذكي مع تحكم أوتوماتيكي بعزم الدوران","أوامر صوتية متطورة وإضاءة محيطية تفاعلية 64 لوناً","مساعد القيادة في الازدحام والبقاء في المسار","عزل صوتي مزدوج للزجاج الأمامي والجانبي"]}]'::jsonb, '[{"name":"فضي سماوي","hex":"#94A3B8","image":"/images/cars/changan-unik.jpg"},{"name":"أبيض كريستالي","hex":"#F3F4F6","image":"/images/cars/changan-unik.jpg"},{"name":"أسود منتصف الليل","hex":"#131C2E","image":"/images/cars/changan-unik.jpg"}]'::jsonb, '{"engine":"2.0L BlueCore Turbo","horsepower":"233 حصان","transmission":"أوتوماتيك 8 سرعات Aisin","fuel":"بنزين","driveType":"دفع رباعي AWD"}'::jsonb, '[{"label":"المحرك وناقل الحركة","values":["2.0T / 8 سرعات","2.0T / 8 سرعات","2.0T / 8 سرعات"]},{"label":"نظام الدفع","values":["أمامي FWD","رباعي ذكي AWD","رباعي ذكي AWD"]},{"label":"مقابض أبواب مخفية","values":[true,true,true]},{"label":"كاميرات 360° + DVR","values":[true,true,true]},{"label":"النظام الصوتي Sony","values":["12 سماعة","14 سماعة","14 سماعة"]},{"label":"سقف بانورامي عملاق","values":[false,true,true]},{"label":"تبريد وتدفئة المقاعد","values":[false,true,true]},{"label":"الجنوط","values":["20 إنش","21 إنش","21 إنش رياضية"]},{"label":"رادار وتحذير الاصطدام","values":[false,true,true]},{"label":"عزل صوتي مزدوج للزجاج","values":[false,false,true]}]'::jsonb, NULL, NULL, true, true, 2),
('car-chery-tiggo8-2026', 'chery-tiggo-8-pro-max-2026', 'شيري', 'CHERY', 'TIGGO 8 PRO MAX', 'شيري تيجو 8 برو ماكس', 2026, 'Executive', 28400, 'دولار', 'ضمان 6 سنوات أو 200,000 كم', 'موديل 2026', '[{"name":"ستاندر","price":28400,"features":["مقصورة عائلية بـ 7 مقاعد مريحة وتكييف للصف الثالث","شاشات مزدوجة منحنية قياس 24.6 بوصة","إضاءة LED كاملة وشاحن لاسلكي سريع 50 واط","حساسات ركن أمامية وخلفية وكاميرا 360"]},{"name":"نص فل","price":31000,"features":["نظام صوتي Sony بـ 8 سماعات محيطية","مقاعد جلد فاخر بتدفئة وتبريد ومقعد مرافق ملكي","سقف بانورامي مع ستارة شمسية كهربائية","باب صندوق خلفي كهربائي يفتح بالاستشعار"]},{"name":"فل كامل","price":33900,"features":["نظام دفع رباعي ذكي AWD لثبات فائق في المنعطفات","شاشة عرض أمامية HUD وباقة ADAS للأمان المتكامل","نظام تنقية هواء المقصورة N95 وإضاءة ترحيبية","10 وسائد هوائية وحماية شاملة لجميع الركاب"]}]'::jsonb, '[{"name":"أبيض لؤلؤي","hex":"#F8FAFC","image":"/images/cars/chery-tiggo8.jpg"},{"name":"كحلي ياقوتي","hex":"#122B56","image":"/images/cars/chery-tiggo8.jpg"},{"name":"أسود كربوني","hex":"#182030","image":"/images/cars/chery-tiggo8.jpg"}]'::jsonb, '{"engine":"2.0L TGDI Turbo","horsepower":"254 حصان","transmission":"أوتوماتيك 7 سرعات DCT","fuel":"بنزين","driveType":"دفع رباعي AWD"}'::jsonb, '[{"label":"سعة المقاعد","values":["7 مقاعد عائلية","7 مقاعد عائلية","7 مقاعد فاخرة"]},{"label":"نظام الدفع","values":["أمامي FWD","أمامي FWD","رباعي ذكي AWD"]},{"label":"شاشة منحنية 24.6 بوصة","values":[true,true,true]},{"label":"شاحن لاسلكي 50 واط","values":[true,true,true]},{"label":"النظام الصوتي Sony","values":["6 سماعات","8 سماعات","8 سماعات"]},{"label":"سقف بانورامي كهربائي","values":[false,true,true]},{"label":"تبريد وتدفئة + مقعد ملكي","values":[false,true,true]},{"label":"باب صندوق كهربائي","values":[false,true,true]},{"label":"شاشة عرض أمامية HUD","values":[false,false,true]},{"label":"باقة ADAS و 10 وسائد","values":["6 وسائد","8 وسائد","10 وسائد + ADAS"]}]'::jsonb, NULL, NULL, true, true, 3),
('car-mg-hs-2026', 'mg-hs-trophy-2026', 'إم جي', 'MG', 'HS TROPHY', 'إم جي HS الجديدة كلياً', 2026, 'SUV', 23900, 'دولار', 'ضمان 6 سنوات أو 200,000 كم', 'وصل حديثاً', '[{"name":"ستاندر","price":23900,"features":["الجيل الجديد كلياً بتصميم أوروبي رياضي جريء","شاشتان متصلتان قياس 12.3 بوصة للعدادات والترفيه","أنظمة أمان MG Pilot المتكاملة للمساعدة على القيادة","مصابيح LED كاملة وحساسات ركن خلفية"]},{"name":"نص فل","price":25800,"features":["كاميرات محيطية 360 درجة عالية الوضوح","مقاعد جلد فاخرة بضبط كهربائي ودعم Apple CarPlay","سقف بانورامي واسع وشاحن هاتف لاسلكي","جنوط ألمنيوم ثنائية اللون مقاس 19 إنش"]},{"name":"فل كامل","price":28200,"features":["فئة Trophy الرياضية مع باب صندوق كهربائي ذكي","مثبت سرعة راداري متكيف ومراقبة النقط العمياء","مقاعد أمامية بتدفئة وذاكرة مع إضاءة محيطية","نظام صوتي بـ 8 سماعات ومرايا تطوى تلقائياً"]}]'::jsonb, '[{"name":"أبيض لؤلؤي","hex":"#F8FAFC","image":"/images/cars/mg-hs.jpg"},{"name":"رمادي ميتاليك","hex":"#475569","image":"/images/cars/mg-hs.jpg"},{"name":"أسود لامع","hex":"#111827","image":"/images/cars/mg-hs.jpg"}]'::jsonb, '{"engine":"1.5L Turbo","horsepower":"170 حصان","transmission":"أوتوماتيك 7 سرعات DCT","fuel":"بنزين","driveType":"دفع أمامي FWD"}'::jsonb, '[{"label":"المحرك والناقل","values":["1.5T / 7 DCT","1.5T / 7 DCT","1.5T / 7 DCT"]},{"label":"شاشتان 12.3 بوصة","values":[true,true,true]},{"label":"كاميرا رؤية","values":["كاميرا خلفية","محيطية 360°","محيطية 360° HD"]},{"label":"سقف بانورامي","values":[false,true,true]},{"label":"شاحن هاتف لاسلكي","values":[false,true,true]},{"label":"الجنوط","values":["18 إنش","19 إنش","19 إنش رياضية"]},{"label":"تدفئة وذاكرة المقاعد","values":[false,false,true]},{"label":"باب صندوق كهربائي","values":[false,false,true]},{"label":"مثبت سرعة راداري","values":[false,false,true]},{"label":"النظام الصوتي","values":["6 سماعات","6 سماعات","8 سماعات"]}]'::jsonb, NULL, NULL, true, true, 4),
('car-kaiyi-x3pro-2026', 'kaiyi-x3-pro-2026', 'كايي', 'KAIYI', 'X3 PRO', 'كايي X3 برو الاقتصادية', 2026, 'SUV', 16900, 'دولار', 'ضمان 5 سنوات أو 150,000 كم', 'الأكثر طلباً', '[{"name":"ستاندر","price":16900,"features":["محرك تيربو اقتصادي متفوق باستهلاك الوقود","شاشة لمس 10.25 بوصة ولوحة عدادات رقمية","مصابيح LED نهارية وعجلات ألمنيوم رياضية","أنظمة سلامة ABS و EBD ومساعد صعود المرتفعات"]},{"name":"نص فل","price":18200,"features":["كاميرات محيطية 360 درجة لسهولة الركن بالمدينة","سقف بانورامي زجاجي ومقاعد جلد أنيقة","شاحن هاتف لاسلكي ودخول ذكي بالبصمة","مرايا جانبية كهربائية مع تسخين تلقائي"]},{"name":"فل كامل","price":19600,"features":["حزمة رياضية بلمسات خارجية حمراء وجنوط 18 إنش","نظام صوتي مطور وإضاءة محيطية ذكية","ضبط كهربائي لمقعد السائق ووسائد هوائية جانبية","مثبت سرعة ونظام مراقبة ضغط الإطارات TPMS"]}]'::jsonb, '[{"name":"أزرق فيروزي","hex":"#0284C7","image":"/images/cars/kaiyi-x3pro.jpg"},{"name":"أبيض جليدي","hex":"#F9FAFB","image":"/images/cars/kaiyi-x3pro.jpg"},{"name":"رمادي سايبر","hex":"#4B5563","image":"/images/cars/kaiyi-x3pro.jpg"}]'::jsonb, '{"engine":"1.5L Turbo","horsepower":"156 حصان","transmission":"أوتوماتيك CVT (9 سرعات)","fuel":"بنزين","driveType":"دفع أمامي FWD"}'::jsonb, '[{"label":"المحرك والناقل","values":["1.5T / CVT","1.5T / CVT","1.5T / CVT"]},{"label":"شاشة لمس 10.25 بوصة","values":[true,true,true]},{"label":"مصابيح LED نهارية","values":[true,true,true]},{"label":"كاميرات 360°","values":["كاميرا خلفية",true,true]},{"label":"سقف بانورامي زجاجي","values":[false,true,true]},{"label":"مقاعد جلد وشاحن لاسلكي","values":[false,true,true]},{"label":"الجنوط الرياضية","values":["17 إنش","17 إنش","18 إنش + لمسات حمراء"]},{"label":"ضبط كهربائي للسائق","values":[false,false,true]},{"label":"وسائد هوائية جانبية","values":[false,false,true]}]'::jsonb, NULL, NULL, true, true, 5),
('car-byd-songplus-2026', 'byd-song-plus-dmi-2026', 'بي واي دي', 'BYD', 'SONG PLUS DM-i', 'بي واي دي سونغ بلس هايبرد', 2026, 'SUV', 26800, 'دولار', 'ضمان 6 سنوات + 8 سنوات للبطارية', 'وصل حديثاً', '[{"name":"ستاندر","price":26800,"features":["تقنية DM-i الهجينة فائقة التوفير للوقود","مدى كهربائي خالص 110 كم ومدى إجمالي يتجاوز 1100 كم","شاشة BYD الدوارة 12.8 بوصة","بطارية Blade فائقة الأمان ومضادة للاشتعال"]},{"name":"نص فل","price":29400,"features":["شاشة دوارة كبرى قياس 15.6 بوصة مع نظام DiLink","مدى كهربائي 150 كم مع دعم الشحن السريع DC","سقف بانورامي ومقاعد جلد فاخرة بتبريد وتدفئة","نظام صوتي Infinity بـ 10 سماعات"]},{"name":"فل كامل","price":32000,"features":["شاشة عرض أمامية HUD ونظام قيادة ذكي DiPilot","نظام تنبيه النقط العمياء والفرملة التلقائية للطوارئ","شاحنان لاسلكيان + خاصية تزويد الأجهزة بالكهرباء V2L","إضاءة محيطية 31 لوناً وباب خلفي كهربائي"]}]'::jsonb, '[{"name":"رمادي تايم","hex":"#526071","image":"/images/cars/byd-songplus.jpg"},{"name":"أزرق سماوي","hex":"#1E3A8A","image":"/images/cars/byd-songplus.jpg"},{"name":"أبيض ثلجي","hex":"#F8FAFC","image":"/images/cars/byd-songplus.jpg"}]'::jsonb, '{"engine":"1.5L DM-i Super Hybrid","horsepower":"218 حصان (هجين)","transmission":"ناقل كهربائي E-CVT","fuel":"هايبرد + شحن (PHEV)","driveType":"دفع أمامي FWD"}'::jsonb, '[{"label":"المدى الكهربائي الخالص","values":["110 كم","150 كم","150 كم"]},{"label":"بطارية Blade فائقة الأمان","values":[true,true,true]},{"label":"الشاشة الدوارة","values":["12.8 بوصة","15.6 بوصة","15.6 بوصة"]},{"label":"شحن سريع DC + V2L","values":[false,true,true]},{"label":"سقف بانورامي","values":[true,true,true]},{"label":"تبريد وتدفئة المقاعد","values":[false,true,true]},{"label":"النظام الصوتي","values":["6 سماعات","Infinity 10 سماعات","Infinity 10 سماعات"]},{"label":"شاشة عرض أمامية HUD","values":[false,false,true]},{"label":"قيادة ذكية DiPilot","values":[false,false,true]},{"label":"إضاءة محيطية 31 لوناً","values":[false,false,true]}]'::jsonb, NULL, NULL, false, true, 6),
('car-haval-h6-2026', 'haval-h6-hev-2026', 'هافال', 'HAVAL', 'H6 HEV ULTRA', 'هافال H6 هايبرد', 2026, 'SUV', 25900, 'دولار', 'ضمان 6 سنوات أو 200,000 كم', 'موديل 2026', '[{"name":"ستاندر","price":25900,"features":["نظام هايبرد ذاتي الشحن لا يحتاج لمقبس كهربائي","شاشة لمس 12.3 بوصة + شاشة عدادات رقمية 10.25 بوصة","مصابيح LED كاملة مع أضواء نهارية ومثبت سرعة","هيكل فولاذي عالي الصلابة مع 6 وسائد هوائية"]},{"name":"نص فل","price":28200,"features":["كاميرات محيطية 360 درجة ونظام ركن ذكي","سقف بانورامي زجاجي قابل للفتح","شاحن لاسلكي ومقاعد جلدية بضبط كهربائي","تكييف ثنائي المناطق مع فتحات خلفية"]},{"name":"فل كامل","price":30800,"features":["فئة Ultra بأعلى تجهيزات الأمان والقيادة شبه الذاتية","شاشة عرض على الزجاج الأمامي HUD وباب صندوق كهربائي","تهوية وتبريد للمقاعد الأمامية ونظام صوتي محيطي","رادار تفاعلي مع تحذير النقط العمياء والفرملة الطارئة"]}]'::jsonb, '[{"name":"أسود ملكي","hex":"#0F172A","image":"/images/cars/haval-h6.jpg"},{"name":"أبيض لؤلؤي","hex":"#F8FAFC","image":"/images/cars/haval-h6.jpg"},{"name":"رمادي معدني","hex":"#64748B","image":"/images/cars/haval-h6.jpg"}]'::jsonb, '{"engine":"1.5L Turbo Hybrid","horsepower":"240 حصان","transmission":"ناقل هايبرد مزدوج DHT","fuel":"هايبرد ذاتي الشحن (HEV)","driveType":"دفع أمامي FWD"}'::jsonb, '[{"label":"النظام الهجين (240 حصان)","values":["HEV ذاتي الشحن","HEV ذاتي الشحن","HEV ذاتي الشحن"]},{"label":"الشاشات الرقمية","values":["12.3 + 10.25 بوصة","12.3 + 10.25 بوصة","12.3 + HUD أمامي"]},{"label":"كاميرات محيطية 360°","values":["كاميرا خلفية",true,true]},{"label":"سقف بانورامي زجاجي","values":[false,true,true]},{"label":"شاحن لاسلكي","values":[false,true,true]},{"label":"ركن آلي ذكي","values":[false,true,true]},{"label":"تبريد وتدفئة المقاعد","values":[false,false,true]},{"label":"باب صندوق كهربائي","values":[false,false,true]},{"label":"رادار ونقط عمياء","values":[false,false,true]}]'::jsonb, NULL, NULL, false, true, 7),
('car-byd-destroyer05-2026', 'byd-destroyer-05-dmi-2026', 'بي واي دي', 'BYD', 'DESTROYER 05', 'بي واي دي ديستروير 05 هايبرد', 2026, 'Sedan', 17500, 'دولار', 'ضمان 5 سنوات + 8 سنوات للبطارية', 'الأكثر طلباً', '[{"name":"ستاندر","price":17500,"features":["استهلاك وقود استثنائي 3.8 لتر / 100 كم","مدى كهربائي خالص 55 كم يومياً داخل المدينة","شاشة وسطية دوارة ذكية ومقاعد جلد رياضية","تشغيل ذكي بالبطاقة NFC والهاتف"]},{"name":"نص فل","price":19800,"features":["بطارية أكبر بمدى كهربائي 120 كم","فتحة سقف كهربائية وكاميرات محيطية 360 درجة","تكييف أوتوماتيكي ثنائي المناطق","دعم الشحن السريع وتزويد الكهرباء الخارجية V2L"]},{"name":"فل كامل","price":21900,"features":["شاشة دوارة كبرى 15.6 بوصة مع باقة DiPilot","مثبت سرعة راداري متكيف وتنبيه النقط العمياء","تدفئة المقاعد الأمامية مع ضبط كهربائي كامل","إضاءة محيطية فاخرة وحساسات أمامية وخلفية"]}]'::jsonb, '[{"name":"رمادي تايم","hex":"#64748B","image":"/images/cars/byd-destroyer05.jpg"},{"name":"أبيض ثلجي","hex":"#F8FAFC","image":"/images/cars/byd-destroyer05.jpg"},{"name":"أسود منتصف الليل","hex":"#111827","image":"/images/cars/byd-destroyer05.jpg"}]'::jsonb, '{"engine":"1.5L DM-i Super Hybrid","horsepower":"197 حصان (هجين)","transmission":"ناقل كهربائي E-CVT","fuel":"هايبرد اقتصادي (PHEV)","driveType":"دفع أمامي FWD"}'::jsonb, '[{"label":"المدى الكهربائي الخالص","values":["55 كم","120 كم","120 كم"]},{"label":"تشغيل NFC والهاتف","values":[true,true,true]},{"label":"الشاشة الدوارة","values":["12.8 بوصة","12.8 بوصة","15.6 بوصة"]},{"label":"فتحة سقف كهربائية","values":[false,true,true]},{"label":"كاميرات 360°","values":["خلفية فقط",true,true]},{"label":"شحن سريع + V2L","values":[false,true,true]},{"label":"تدفئة وضبط كهربائي","values":[false,false,true]},{"label":"رادار متكيف DiPilot","values":[false,false,true]},{"label":"إضاءة محيطية فاخرة","values":[false,false,true]}]'::jsonb, NULL, NULL, false, true, 8)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.al_yaqeen_settings (id, config) VALUES (
  'default',
  '{
    "heroBadge": "معرض السيارات الحديثة — موديل 2026",
    "heroTitlePrefix": "فخامة الجديد..",
    "heroTitleHighlight": "بثقة اليقين",
    "heroSubtitle": "نخبة أحدث السيارات الحديثة والهجينة الجديدة كلياً في السوق السوري، بفحص شامل وتجهيزات تقنية فائقة وتسليم فوري.",
    "heroCtaText": "تصفح السيارات الجديدة",
    "heroImage": "/images/hero-car.png",
    "heroCarModelLabel": "GEELY MONJARO 2026",
    "heroCarPrice": 34800,
    "spotlightCarId": "car-jetour-t2-2026",
    "trendingCarId": "car-jetour-t2-2026",
    "trendingBadge": "نجمة المعرض — الأكثر طلباً 2026",
    "trendingTitleLabel": "السيارة المميزة:",
    "trendingModelEn": "JETOUR T2 4WD XWD",
    "trendingModelAr": "جيتور T2 الدفع الرباعي",
    "trendingDescription": "السيارة الأكثر طلباً في السوق السوري بفضل تصميمها العصري الجريء، نظام الدفع الرباعي الذكي XWD، محرك 2.0T قوي، ومقصورة فاخرة بشاشات عالية الدقة مع تسليم فوري.",
    "trendingImage": "/images/cars/jetour-t2.jpg",
    "trendingStatusPill": "جديد كلياً • تسليم فوري",
    "trendingCtaText": "احجز موعداً لتجربة القيادة",
    "whatsappNumber": "963933530781",
    "phoneDisplay": "+963 933 530 781",
    "showroomAddress": "حلب — مدينة الباب، معرض اليقين لتجارة السيارات",
    "workingHours": "السبت – الخميس: 10:00 صباحاً – 11:00 مساءً | الجمعة: 4:00 – 11:00 مساءً"
  }'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.al_yaqeen_offers (id, title, description, badge_label, status, target_note) VALUES
('offer-warranty-2026', 'فحص فني شامل وتجهيز مجاني قبل التسليم', 'فحص متكامل للأنظمة الميكانيكية والكهربائية وبطاريات الهايبرد لجميع السيارات المتوفرة في المعرض.', '2026', 'نشط', 'مفعل على جميع السيارات'),
('offer-hybrid-byd', 'باقة صيانة وتجهيز سيارات الهايبرد DM-i', 'فحص شامل مجاني للبطارية ونظام الهايبرد وشاحن منزلي هدية عند حجز BYD وهافال.', 'HYBRID', 'نشط', 'مفعل على فئات الهايبرد'),
('offer-delivery-syria', 'تسليم وفراغ فوري في حلب والمحافظات', 'إنهاء معاملات التسليم والفراغ وشحن السيارة عبر ناقلات مؤمنة بأسرع وقت ممكن.', 'VIP', 'مجدول', 'يبدأ الأسبوع القادم')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.al_yaqeen_quotes (id, customer_name, customer_phone, car_name, car_id, color_and_trim, price, currency, status, source, notes, created_at) VALUES
('quote-1001', 'عمر الحلاق', '+963 944 128 900', 'جيتور T2 الدفع الرباعي 2026', 'car-jetour-t2-2026', 'رملي صحراوي — فل كامل', 38900, 'دولار', 'جديد', 'مقارنة الفئات', 'يرغب بالمعاينة غداً الساعة 1 ظهراً', '2026-12-06T09:15:00.000Z'),
('quote-1002', 'ليث الشامي', '+963 933 450 211', 'بي واي دي سونغ بلس هايبرد', 'car-byd-songplus-2026', 'رمادي تايم — نص فل', 29400, 'دولار', 'تم التواصل', 'بطاقة السيارة', 'تم إرسال تفاصيل المدى الكهربائي والبطارية', '2026-12-06T08:30:00.000Z'),
('quote-1003', 'رامي العلي', '+963 991 812 340', 'جيلي مونجارو الفاخرة', 'car-geely-monjaro-2026', 'أبيض لؤلؤي — فل كامل', 40900, 'دولار', 'تم الحجز', 'بطاقة السيارة', 'حجز مبدئي وتثبيت اللون الأبيض اللؤلؤي', '2026-12-05T17:45:00.000Z')
ON CONFLICT (id) DO NOTHING;