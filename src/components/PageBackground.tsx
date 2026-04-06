import { useLocation } from "react-router-dom";
import BackgroundRotator from "./BackgroundRotator";
import img1 from "../assets/bg.jpg";

const imageSlides = [img1];

const videoSlides = [
  "https://cdn.pixabay.com/video/2024/07/07/219832_large.mp4",
  "https://cdn.pixabay.com/video/2023/01/30/148596-794221551_large.mp4",
];

const VIDEO_PATHS = ["/", "/demo", "/showcase", "/how-it-works","/features", "/contact", "/login"];
const IMAGE_PATHS = ["/live", "/contract", "/dashboard"];

export default function PageBackground() {
  const { pathname } = useLocation();

  const isVideo =
    VIDEO_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/")) &&
    !IMAGE_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));

  return isVideo ? (
    <BackgroundRotator type="video" sources={videoSlides} intervalMs={8000} />
  ) : (
    <BackgroundRotator type="image" sources={imageSlides} intervalMs={8000} />
  );
}