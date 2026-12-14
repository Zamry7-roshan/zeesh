import { redirect } from "next/navigation";

// The old product page now lives at /shop.
export default function ProductPage() {
  redirect("/shop");
}
