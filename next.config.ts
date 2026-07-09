// Next.js yapılandırmasını proje genelinde tek noktadan yönetiyorum.
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["playwright"],
};

export default nextConfig;
