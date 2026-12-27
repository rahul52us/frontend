import PublicOrderTrackClient from "./PublicOrderTrackClient";

export function generateStaticParams() {
  return [{ orderId: "order" }];
}

export default function PublicOrderTrackPage() {
  return <PublicOrderTrackClient />;
}
