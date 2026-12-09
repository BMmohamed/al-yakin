import type { Car, CarGalleryImage } from "@/types/car";

/**
 * Builds a unified exterior + interior photo gallery for any showroom car.
 * Combines explicit gallery items, color-specific exterior shots, and category-matched
 * interior cabin photography.
 */
/**
 * When the admin tagged photos with colors and `colorName` is given, only that
 * color's photos (first) and the untagged/shared ones are returned.
 */
export function getCarGalleryImages(
  car: Car,
  colorName?: string
): CarGalleryImage[] {
  const items: CarGalleryImage[] = [];
  const seenUrls = new Set<string>();

  const pushUnique = (img: CarGalleryImage) => {
    if (!img.url || seenUrls.has(img.url)) return;
    seenUrls.add(img.url);
    items.push(img);
  };

  if (car.gallery && car.gallery.length > 0) {
    const hasColorTags = car.gallery.some((g) => Boolean(g.color));
    if (colorName && hasColorTags) {
      car.gallery.filter((g) => g.color === colorName).forEach(pushUnique);
      car.gallery.filter((g) => !g.color).forEach(pushUnique);
      const color = car.colors.find((c) => c.name === colorName);
      if (color) {
        pushUnique({ url: color.image, label: color.name, type: "خارجية" });
      }
      return items;
    }

    car.gallery.forEach(pushUnique);
    car.colors.forEach((color) => {
      pushUnique({
        url: color.image,
        label: color.name,
        type: "خارجية",
      });
    });
    return items;
  }

  car.colors.forEach((color) => {
    pushUnique({
      url: color.image,
      label: `خارجية — ${color.name}`,
      type: "خارجية",
    });
  });

  const isHybrid =
    car.specs.fuel.includes("هايبرد") ||
    car.specs.fuel.toLowerCase().includes("hybrid") ||
    car.specs.fuel.toLowerCase().includes("dm-i");

  if (car.category === "Luxury" || car.category === "Executive") {
    pushUnique({
      url: "/images/cars/interior-luxury.jpg",
      label: "المقصورة الداخلية الفاخرة والشاشات",
      type: "داخلية",
    });
  }

  if (isHybrid || car.category === "Sedan") {
    pushUnique({
      url: "/images/cars/interior-hybrid.jpg",
      label: "المقصورة الداخلية الحديثة والقيادة الذكية",
      type: "داخلية",
    });
  }

  pushUnique({
    url: "/images/cars/interior-suv.jpg",
    label: "لوحة القيادة والمقاعد الجلدية",
    type: "داخلية",
  });

  if (car.category !== "Luxury" && car.category !== "Executive") {
    pushUnique({
      url: "/images/cars/interior-luxury.jpg",
      label: "تفاصيل المقصورة والكونسول الوسطي",
      type: "داخلية",
    });
  }

  return items;
}
