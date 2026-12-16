/** @type {import('next').NextConfig} */
const nextConfig = { reactStrictMode: true, outputFileTracingIncludes: {'/api/analytics/collect': ['./.geo/dbip-city.mmdb.gz']} };
export default nextConfig;
