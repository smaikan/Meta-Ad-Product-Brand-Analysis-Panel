// Kök sayfaya gelen kullanıcıyı doğrudan reklam arama ekranına yönlendirir.
import { redirect } from "next/navigation";

// Kök rotaya gelen kullanıcıyı uygulamanın ana çalışma alanı olan arama sayfasına taşır.
export default function Home() {
  redirect("/search");
}
