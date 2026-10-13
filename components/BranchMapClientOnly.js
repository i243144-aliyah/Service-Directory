"use client";
import dynamic from "next/dynamic";

// Server Components can't use next/dynamic(ssr:false) directly - only Client
// Components can. This tiny wrapper is the client boundary that does it, so
// the server page below can still import and render it like any component.
const BranchMap = dynamic(() => import("./BranchMap"), { ssr: false });

export default function BranchMapClientOnly(props) {
  return <BranchMap {...props} />;
}
