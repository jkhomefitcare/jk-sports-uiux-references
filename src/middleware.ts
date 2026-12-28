import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isPublicRoute = createRouteMatcher([
  "/",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/book(.*)",
  "/services(.*)",
  "/care-team(.*)",
  "/events(.*)",
  "/store(.*)",
  "/about(.*)",
  "/contact(.*)",
  "/blog(.*)",
  "/faq(.*)",
  "/areas(.*)",
  "/api/bookings(.*)",
  "/api/wa(.*)",
]);

export default clerkMiddleware((auth, req) => {
  if (!isPublicRoute(req)) {
    auth().protect();
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ico|ttf|woff|woff2|eot|otf|ttf|otf|woff2?|mp4|webm|wav|mp3|m4a|aac|oga|ogv|cur|pdf|zip|gz|bmp|tif|tiff|avif|heic|heif|jxl|icns|bmp|cur|ico|pdf|txt|csv|rtf|doc|docx|xls|xlsx|ppt|pptx|odt|ods|odp|xml|json|manifest|webmanifest|appcache|swf|flv|ogx|spx|spx|sf2|sf3|dls|mid|midi|kar|rmi|imy|m3u|m3u8|pls|wax|wvx|asx|axv|axa|axv|smil|smi|srt|vtt|ttml|dfxp|ttml|sbv|webvtt|tt|ttml|ttml|smi|smil|vtt|ttml|ttml|srt|ttml|webvtt|ttml|ttml|smi|smil|vtt|ttml|ttml|srt|ttml|webvtt).*)",
    "/(api|trpc)(.*)",
  ],
};
