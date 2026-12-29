import React from 'react';

export default function PrivacyPage() {
  return (
    <main className="bg-white py-20">
      <div className="mx-auto max-w-3xl px-6 text-left">
        <h1 className="font-display text-3xl font-extrabold text-brand-navy">개인정보처리방침</h1>
        <div className="mt-8 space-y-5 text-sm leading-7 text-slate-600">
          <p>AIVEXA는 문의 답변과 견적 안내를 위해 회사명 또는 의뢰자명, 담당자명, 이메일, 연락처와 문의 내용을 수집합니다.</p>
          <p>수집한 정보는 문의 확인과 회신 목적 외로 사용하지 않으며, 목적 달성 후 1년 이내에 파기합니다.</p>
          <p>민감하거나 기밀인 자료는 1차 문의 단계에서 보내지 마세요. 필요한 경우 별도 전달 및 보안 방식을 협의합니다.</p>
          <p>개인정보 관련 문의: cuitrade76@gmail.com</p>
          <section className="mt-8 border-t border-slate-200 pt-6 space-y-4" aria-labelledby="trade-ai-privacy">
            <h2 id="trade-ai-privacy" className="text-xl font-semibold text-brand-navy">생성형 AI 상담 / AI consultation</h2>
            <p lang="ko">일반 무역 질문에 대한 생성형 답변은 이용자가 별도로 동의한 경우에만 Cloudflare Workers AI에서 처리합니다. 개인정보, 연락처, 기밀사항 또는 영업자료는 입력하지 마십시오. 질문과 직전 질문은 답변 생성을 위해 처리되며, CUITRADE는 이 대화 내용을 상담 데이터베이스에 저장하지 않습니다. 스팸 방지를 위한 요청 제한 및 일별 사용 횟수만 관리합니다. Cloudflare의 데이터 처리 정책 및 예외 사항은 아래 링크에서 확인할 수 있습니다.</p>
            <p lang="en">Generative trade consultation is optional. If you consent, your general question and previous question are processed by Cloudflare Workers AI to generate an answer. Please do not enter personal data, contact information or confidential business information. CUITRADE does not store this AI conversation in its consultation database; request-rate limits and daily usage counts are used to control abuse. Cloudflare's data handling and exceptions are described in the linked policy. AI responses are not confirmed prices, contractual offers or professional advice. A separate inquiry can be submitted for review by email.</p>
            <p><a className="underline" href="https://developers.cloudflare.com/workers-ai/platform/data-usage/">Cloudflare Workers AI data usage</a> · <a className="underline" href="https://www.cloudflare.com/privacypolicy/">Cloudflare Privacy Policy</a></p>
          </section>
        </div>
      </div>
    </main>
  );
}
