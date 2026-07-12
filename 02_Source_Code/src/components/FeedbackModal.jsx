import { useState } from "react";
import { IconCopy, IconX } from "@tabler/icons-react";
import { ui } from "../lib/i18n";

export default function FeedbackModal({ context, language = "zh", onClose }) {
  const [copied, setCopied] = useState(false);
  const issueAddress = window.location.href.split("#")[0] + `#issue=${encodeURIComponent(context?.id ?? context?.title ?? "map")}`;
  const copyAddress = async () => {
    await navigator.clipboard.writeText(issueAddress);
    setCopied(true);
  };
  const isZh = language === "zh";
  const isJa = language === "ja";
  const title = isZh ? "反馈问题" : isJa ? "問題を報告" : "Report a problem";
  const intro = isZh ? "请复制下面的问题地址，然后整理后发送到 bi1xro@163.com。" : isJa ? "下の問題アドレスをコピーし、整理して bi1xro@163.com に送ってください。" : "Copy the issue address below, then organize your report and send it to bi1xro@163.com.";
  const format = isZh ? "推荐格式：问题A  地址地址  问题B  地址地址" : isJa ? "推奨形式：問題A  アドレス  問題B  アドレス" : "Suggested format: Issue A  address  Issue B  address";
  return <div className="modal-backdrop" onPointerDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="feedback-modal" role="dialog" aria-modal="true" aria-labelledby="feedback-title">
      <button className="icon-button modal-close" onClick={onClose} aria-label={ui(language, "close")}><IconX size={21} /></button>
      <h2 id="feedback-title">{title}</h2>
      <p className="feedback-privacy">{intro}</p>
      <p className="feedback-context">{context?.title ?? "China HSR"}</p>
      <textarea value={issueAddress} readOnly rows={3} aria-label="Issue address" />
      <button className="primary-button feedback-submit" type="button" onClick={copyAddress}><IconCopy size={17} /> {copied ? (isZh ? "已复制" : isJa ? "コピーしました" : "Copied") : ui(language, "feedback")}</button>
      <p className="feedback-privacy">{format}</p>
      <p className="feedback-privacy">{isZh ? "请尽量说明：问题位置、实际情况、期望修正内容。" : isJa ? "問題の位置、現状、希望する修正内容も書いてください。" : "Please include the location, what is wrong, and the correction you expect."}</p>
    </section>
  </div>;
}
