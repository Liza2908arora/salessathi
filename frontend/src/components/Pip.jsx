import { useId } from "react";

const VALID_POSES = new Set(["hello", "thinking", "searching", "celebrate", "guide", "oops"]);

export default function Pip({ pose = "hello", className = "" }) {
  const safePose = VALID_POSES.has(pose) ? pose : "hello";
  const id = useId().replace(/:/g, "");
  const renderArm = (path, handX, handY, className) => (
    <g className={className}>
      <path d={path} stroke="#D3C5F1" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
      <path d={path} stroke={`url(#${id}-shell)`} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={handX} cy={handY} r="8" fill="#FFF8EF" stroke="#D3C5F1" strokeWidth="3" />
    </g>
  );
  const leftArm = safePose === "celebrate"
    ? renderArm("M88 183L67 163L61 141", 59, 138, "pip-left-arm pip-wave-arm")
    : renderArm("M88 183L69 198L64 212", 62, 215, "pip-left-arm");
  let rightArmPath = "M190 183L214 200L230 207";
  let rightHand = [234, 210];
  if (safePose === "hello") {
    rightArmPath = "M190 183L213 160L222 137";
    rightHand = [224, 134];
  } else if (safePose === "thinking") {
    rightArmPath = "M190 183L211 173L199 157";
    rightHand = [197, 154];
  } else if (safePose === "searching") {
    rightArmPath = "M190 183L213 160L223 140";
    rightHand = [226, 137];
  } else if (safePose === "guide") {
    rightArmPath = "M190 183L216 168L235 160";
    rightHand = [242, 157];
  } else if (safePose === "celebrate") {
    rightArmPath = "M190 183L212 158L223 137";
    rightHand = [226, 134];
  }
  const rightArm = renderArm(
    rightArmPath,
    rightHand[0],
    rightHand[1],
    `pip-right-arm${safePose === "hello" || safePose === "celebrate" ? " pip-wave-arm" : ""}`,
  );

  return (
    <div className={`pip pip-${safePose} ${className}`} aria-hidden="true">
      <svg viewBox="0 0 280 280" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id={`${id}-shell`} x1="79" y1="61" x2="197" y2="224" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFFDF8" />
            <stop offset="1" stopColor="#EDE7FF" />
          </linearGradient>
          <linearGradient id={`${id}-ear`} x1="39" y1="100" x2="77" y2="154" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFE7A8" />
            <stop offset="1" stopColor="#FFB995" />
          </linearGradient>
          <radialGradient id={`${id}-face`} cx="0" cy="0" r="1" gradientTransform="matrix(0 70 -87 0 140 119)" gradientUnits="userSpaceOnUse">
            <stop stopColor="#292642" />
            <stop offset="1" stopColor="#17162D" />
          </radialGradient>
          <radialGradient id={`${id}-iris`} cx="0" cy="0" r="1" gradientTransform="matrix(0 24 -22 0 0 0)" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFE8B7" />
            <stop offset=".62" stopColor="#FFB898" />
            <stop offset="1" stopColor="#F5829B" />
          </radialGradient>
          <linearGradient id={`${id}-leaf`} x1="110" y1="44" x2="169" y2="19" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFF8D6" />
            <stop offset="1" stopColor="#FFE69C" />
          </linearGradient>
        </defs>

        <path className="pip-twinkle" d="M43 69L48 80L59 85L48 90L43 101L38 90L27 85L38 80L43 69Z" fill="white" />
        <path className="pip-twinkle pip-twinkle-delay" d="M222 48L226 57L235 61L226 65L222 74L218 65L209 61L218 57L222 48Z" fill="#FFF2C9" />
        <path className="pip-twinkle" d="M242 199L246 208L255 212L246 216L242 225L238 216L229 212L238 208L242 199Z" fill="white" />

        <ellipse cx="141" cy="266" rx="55" ry="8" fill="#4B3F82" opacity=".14" />
        <g className="pip-float">
          <path d="M120 226L116 249" stroke="#D3C5F1" strokeWidth="17" strokeLinecap="round" />
          <path d="M120 226L116 249" stroke={`url(#${id}-shell)`} strokeWidth="11" strokeLinecap="round" />
          <path d="M160 226L164 249" stroke="#D3C5F1" strokeWidth="17" strokeLinecap="round" />
          <path d="M160 226L164 249" stroke={`url(#${id}-shell)`} strokeWidth="11" strokeLinecap="round" />
          <ellipse cx="110" cy="253" rx="16" ry="9" fill={`url(#${id}-shell)`} stroke="#D3C5F1" strokeWidth="3" />
          <ellipse cx="170" cy="253" rx="16" ry="9" fill={`url(#${id}-shell)`} stroke="#D3C5F1" strokeWidth="3" />
          <path d="M110 179C112 168 124 163 140 163C156 163 168 168 170 179L180 220C182 230 176 237 166 237H114C104 237 98 230 100 220L110 179Z" fill={`url(#${id}-shell)`} stroke="#D3C5F1" strokeWidth="4" />
          <rect x="121" y="207" width="38" height="20" rx="8" fill="#E8E1FF" stroke="#D3C5F1" strokeWidth="2" />
          <circle cx="140" cy="217" r="4" fill="#8B7CF6" />

          <path d="M111 64C104 52 96 44 87 38" stroke="#8E6C58" strokeWidth="6" strokeLinecap="round" />
          <path d="M153 59C160 47 168 39 178 34" stroke="#8E6C58" strokeWidth="6" strokeLinecap="round" />
          <path d="M86 38C67 29 53 31 49 42C61 55 77 55 94 46L86 38Z" fill={`url(#${id}-leaf)`} stroke="white" strokeWidth="3" />
          <path d="M178 34C180 17 193 11 204 17C205 31 195 44 177 49L178 34Z" fill={`url(#${id}-leaf)`} stroke="white" strokeWidth="3" />
          <path className="pip-leaf-vein" d="M61 40C72 42 81 44 91 45M194 22C190 31 185 39 179 45" stroke="#F5C779" strokeWidth="2" strokeLinecap="round" opacity=".8" />

          <path d="M58 104C58 72 83 52 140 52C197 52 222 72 222 104V139C222 176 191 199 140 199C89 199 58 176 58 139V104Z" fill={`url(#${id}-shell)`} stroke="#D3C5F1" strokeWidth="4" />
          <rect x="39" y="98" width="31" height="62" rx="15.5" fill={`url(#${id}-ear)`} stroke="#D3C5F1" strokeWidth="4" />
          <rect x="210" y="98" width="31" height="62" rx="15.5" fill={`url(#${id}-ear)`} stroke="#D3C5F1" strokeWidth="4" />
          <rect x="47" y="111" width="23" height="36" rx="11.5" fill="#FFF5E9" opacity=".9" />
          <rect x="210" y="111" width="23" height="36" rx="11.5" fill="#FFF5E9" opacity=".9" />

          <rect x="73" y="72" width="134" height="112" rx="45" fill={`url(#${id}-face)`} stroke="#E4D9F9" strokeWidth="4" />
          {safePose !== "celebrate" && (
            <>
              <g className="pip-blink">
                <ellipse cx="116" cy="124" rx="17" ry="22" fill={`url(#${id}-iris)`} />
                <ellipse cx="116" cy="126" rx="8" ry="12" fill="#4B2D3C" />
                <circle cx="110" cy="116" r="5" fill="white" />
                <circle cx="121" cy="132" r="2.5" fill="#FFE8B7" />
              </g>
              <g className="pip-blink pip-blink-right">
                <ellipse cx="164" cy="124" rx="17" ry="22" fill={`url(#${id}-iris)`} />
                <ellipse cx="164" cy="126" rx="8" ry="12" fill="#4B2D3C" />
                <circle cx="158" cy="116" r="5" fill="white" />
                <circle cx="169" cy="132" r="2.5" fill="#FFE8B7" />
              </g>
            </>
          )}
          {safePose === "celebrate" && (
            <>
              <path d="M99 130C103 119 110 116 116 129C122 116 129 119 133 130" stroke="#FFC7A6" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M147 130C151 119 158 116 164 129C170 116 177 119 181 130" stroke="#FFC7A6" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
            </>
          )}

          {safePose === "oops" ? (
            <>
              <path d="M108 164C116 154 126 154 140 164C154 154 164 154 172 164" stroke="#FFB7A7" strokeWidth="5" strokeLinecap="round" />
              <path className="pip-tear" d="M192 113C186 123 184 129 192 134C200 129 198 123 192 113Z" fill="#8FD3FF" stroke="white" strokeWidth="2" />
            </>
          ) : safePose === "thinking" ? (
            <path d="M132 160C137 157 143 157 148 160" stroke="#FFC7A6" strokeWidth="4" strokeLinecap="round" />
          ) : safePose === "celebrate" ? (
            <>
              <path d="M127 153C132 145 148 145 153 153C153 164 144 171 140 172C136 171 127 164 127 153Z" fill="#FF8FA3" stroke="#FFE1B0" strokeWidth="3" />
              <ellipse cx="140" cy="166" rx="7" ry="4" fill="#FF6F8E" />
            </>
          ) : safePose === "oops" ? null : (
            <path d="M130 158C136 166 145 166 151 158" stroke="#FFC7A6" strokeWidth="4" strokeLinecap="round" />
          )}

          {safePose !== "oops" && (
            <>
              <ellipse cx="94" cy="151" rx="8" ry="4" fill="#FF9DAD" opacity=".65" />
              <ellipse cx="186" cy="151" rx="8" ry="4" fill="#FF9DAD" opacity=".65" />
            </>
          )}

          {leftArm}
          {rightArm}

          {safePose === "searching" && (
            <g className="pip-magnifier">
              <circle cx="217" cy="100" r="25" fill="#F9F5FF" fillOpacity=".45" stroke="#7767D8" strokeWidth="7" />
              <path d="M235 118L254 137" stroke="#6B5BD6" strokeWidth="9" strokeLinecap="round" />
              <path d="M202 91C206 82 214 77 223 77" stroke="white" strokeWidth="4" strokeLinecap="round" opacity=".9" />
              <path className="pip-scan-line" d="M200 100H234" stroke="#8B7CF6" strokeWidth="3" strokeLinecap="round" />
            </g>
          )}

          {safePose === "thinking" && (
            <g className="pip-question">
              <circle cx="229" cy="58" r="17" fill="white" stroke="#D6CDEB" strokeWidth="2" />
              <text x="229" y="65" textAnchor="middle" fill="#6B5BD6" fontSize="21" fontWeight="700" fontFamily="Inter, sans-serif">?</text>
              <circle cx="207" cy="74" r="4" fill="white" />
              <circle cx="199" cy="82" r="2.5" fill="white" />
            </g>
          )}

          {safePose === "celebrate" && (
            <g className="pip-confetti">
              <circle cx="62" cy="88" r="4" fill="#FFC94D" />
              <circle cx="223" cy="80" r="4" fill="#8B7CF6" />
              <circle cx="230" cy="175" r="4" fill="#FF8FA3" />
              <path d="M57 170L65 174" stroke="#FFC94D" strokeWidth="4" strokeLinecap="round" />
              <path d="M224 132L231 128" stroke="#2BB5A5" strokeWidth="4" strokeLinecap="round" />
            </g>
          )}
        </g>
      </svg>
    </div>
  );
}
