// The robot from the hockey rink and the 404 page, without a face. Drawn around
// the middle of its feet.
const BODY =
  "M-13 -34h26q4 0 4 4v12q0 4 -4 4h-26q-4 0 -4 -4v-12q0 -4 4 -4z" + // head
  "M-8 -14v8q0 3 3 3h10q3 0 3 -3v-8M-4 -3v3M4 -3v3M0 -34v-4"; // body, antenna
const BONE =
  "M-4 -40.5a2 2 0 1 0 -2.5 1.5a2 2 0 1 0 2.5 1.5h8a2 2 0 1 0 2.5 -1.5a2 2 0 1 0 -2.5 -1.5z";

export default function Bonehead() {
  return (
    <>
      <path d={BODY} />
      <path data-fill="background" d={BONE} />
    </>
  );
}
