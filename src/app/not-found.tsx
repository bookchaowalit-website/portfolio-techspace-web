import Link from "next/link";
import { Frame } from "@/components/stack-views";

// The not-found page keeps the Reader frame (skip link, header, footer) and answers with a 404 status.
export default function NotFound() {
  return (
    <Frame current="tools">
      <section className="rs-empty">
        <h2>Page not found</h2>
        <p>This page does not exist. Go back to the <Link href="/">tools list</Link>.</p>
      </section>
    </Frame>
  );
}
