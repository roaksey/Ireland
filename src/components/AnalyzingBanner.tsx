import React, { useEffect, useState } from "react";
import { specialCharacterRemove } from "../utils/func.inc";

export const AnalyzingBanner: React.FC<{ streamStatus?: string, progress?: number }> = ({ streamStatus, progress }) => {
  const [dots, setDots] = useState(0);

  useEffect(() => {
    // console.log("Status:", streamStatus);
    const id = setInterval(() => setDots((d) => (d + 1) % 4), 500);
    return () => clearInterval(id);
  }, [streamStatus]);

  return (
    <div className="analyzing-wrap padding-10" aria-live="polite">
      <div className="analyzing-row">
        <span className="spinner" aria-hidden />
        <span className="analyzing-text muted-alt">
          {streamStatus && specialCharacterRemove(streamStatus)} {streamStatus && '.'.repeat(dots)} {progress && `${progress}%`}
        </span>
        <span className="caret" aria-hidden>▌</span>
      </div>

      <div className="progress" role="progressbar" aria-valuetext="Analyzing">
        <div className="bar" />
      </div>

      <div className="tip small muted-alt">
        Parsing sections and clauses; this may take a moment for large files.
      </div>
    </div>
  );
};