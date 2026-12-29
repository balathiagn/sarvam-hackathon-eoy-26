import {
  makeReview,
  local,
  type Clause,
  type Lang,
  type Review,
  type Pair,
} from './model'
export const library = [
  ['Wage settlement', 'Wages & instalments'],
  ['Rental agreement', 'Rent & security deposit'],
  ['Employment contract', 'Pay & notice period'],
  ['Loan agreement', 'Interest & repayments'],
  ['General settlement', 'Compensation & releases'],
  ['Revised wage settlement', 'Revised draft'],
]
export function sample(id: number, lang: Lang) {
  const l = (en: string, ta: string, hi: string) => local(lang, en, ta, hi)
  const revised = id === 5
  const terms = (
    title: string,
    category: string,
    quote: string,
    askEnglish: string,
    taQ: string,
    hiQ: string,
    ta: string,
    hi: string,
    lawyer: string,
    english = quote,
  ): Clause => ({
    id: '',
    page: 1,
    title,
    category,
    quote,
    plain: l(english, ta, hi),
    english,
    question: l(askEnglish, taQ, hiQ),
    askEnglish,
    lawyer,
  })
  const wage = [
    terms(
      'Payment schedule',
      'Payment',
      revised
        ? 'The employer shall pay ₹45,000 in nine equal monthly instalments towards full and final settlement of the specified wage claims.'
        : 'The employer shall pay ₹60,000 in six equal monthly instalments towards full and final settlement of the specified wage claims.',
      'How much do you expect to receive each month?',
      'மாதம் எவ்வளவு கிடைக்கும் என்று நினைக்கிறீர்கள்?',
      'आपको हर महीने कितने रुपये मिलेंगे?',
      revised
        ? 'மொத்தம் ₹45,000. ஒன்பது மாதங்களுக்கு மாதம் ₹5,000.'
        : 'மொத்தம் ₹60,000. ஆறு மாதங்களுக்கு மாதம் ₹10,000.',
      'कुल ' +
        (revised
          ? '₹45,000, नौ महीने तक ₹5,000'
          : '₹60,000, छह महीने तक ₹10,000') +
        ' प्रति माह।',
      'What happens if the employer misses an instalment?',
      revised
        ? 'The employer pays ₹5,000 a month for nine months, totalling ₹45,000.'
        : 'The employer pays ₹10,000 a month for six months, totalling ₹60,000.',
    ),
    terms(
      'First payment',
      'Deadline',
      'The first instalment falls due on 5 ' +
        (revised ? 'March' : 'January') +
        ' 2027.',
      'When is the first payment due?',
      'முதல் தவணை எப்போது செலுத்த வேண்டும்?',
      'पहली किस्त कब देनी है?',
      'முதல் தவணை 5 ' +
        (revised ? 'மார்ச்' : 'ஜனவரி') +
        ' 2027 அன்று செலுத்த வேண்டும்.',
      'पहली किस्त 5 ' + (revised ? 'मार्च' : 'जनवरी') + ' 2027 को देनी है।',
      'What record should I keep of each payment?',
    ),
    terms(
      'Claims covered',
      'Waiver',
      revised
        ? 'The release covers all employment claims once the last payment is received.'
        : 'The release covers only unpaid wages for August to October 2026 once the last payment is received.',
      'Which claims does the release cover and when?',
      'எந்தக் கோரிக்கைகள் எப்போது முடிவுக்கு வரும்?',
      'कौन से दावे कब समाप्त होंगे?',
      revised
        ? 'கடைசித் தவணைக்குப் பிறகு வேலை தொடர்பான எல்லா கோரிக்கைகளும் முடிவுக்கு வரும்.'
        : 'கடைசித் தவணைக்குப் பிறகு ஆகஸ்ட் முதல் அக்டோபர் 2026 வரையிலான ஊதியக் கோரிக்கைகள் மட்டுமே முடிவுக்கு வரும்.',
      revised
        ? 'अंतिम भुगतान के बाद रोजगार के सभी दावे समाप्त होंगे।'
        : 'अंतिम भुगतान के बाद केवल अगस्त से अक्टूबर 2026 की बकाया मज़दूरी के दावे समाप्त होंगे।',
      'Which claims, if any, could still be raised after the final payment?',
    ),
    terms(
      'Proof of payment',
      'Responsibility',
      'The employer shall give the worker a receipt after every transfer.',
      'Who gives a receipt and when?',
      'ரசீதை யார் எப்போது கொடுக்க வேண்டும்?',
      'रसीद कौन और कब देगा?',
      'ஒவ்வொரு பணப்பரிமாற்றத்திற்கும் பிறகு முதலாளி ரசீது தர வேண்டும்.',
      'हर भुगतान के बाद नियोक्ता रसीद देगा।',
      'How can I request a missing receipt?',
    ),
  ]
  wage[0].schedule = revised
    ? { total: 45000, monthly: 5000, months: 9 }
    : { total: 60000, monthly: 10000, months: 6 }
  const sets = [
    wage,
    [
      terms(
        'Monthly rent',
        'Payment',
        'The tenant shall pay ₹18,000 by the fifth day of every month.',
        'How much rent do you pay, and by when?',
        'வாடகை எவ்வளவு? எப்போது செலுத்த வேண்டும்?',
        'कितना किराया कब तक देना है?',
        'ஒவ்வொரு மாதமும் ஐந்தாம் தேதிக்குள் ₹18,000 செலுத்த வேண்டும்.',
        'हर महीने की पाँच तारीख तक ₹18,000 देने हैं।',
        'Is there a grace period for late rent?',
      ),
      terms(
        'Security deposit',
        'Condition',
        'The landlord shall return the ₹50,000 deposit within 15 days of receiving the keys.',
        'When should the landlord return the deposit?',
        'முன்பணம் எப்போது திருப்பித் தர வேண்டும்?',
        'जमा राशि कब वापस मिलेगी?',
        'சாவியைப் பெற்ற 15 நாட்களுக்குள் ₹50,000 திருப்பித் தர வேண்டும்.',
        'चाबी मिलने के 15 दिन के भीतर ₹50,000 वापस मिलेंगे।',
        'What counts as proof that I returned the keys?',
      ),
      terms(
        'Deductions',
        'Responsibility',
        'The landlord must provide invoices for all repair deductions.',
        'What must the landlord provide for repair deductions?',
        'பழுதுபார்ப்புக் கழிவுகளுக்கு என்ன தர வேண்டும்?',
        'मरम्मत की कटौती के लिए क्या देना होगा?',
        'வீட்டு உரிமையாளர் பழுதுபார்ப்புக்கான பில்களைத் தர வேண்டும்.',
        'मकान मालिक को मरम्मत के बिल देने होंगे।',
        'How is ordinary wear distinguished from damage?',
      ),
    ],
    [
      terms(
        'Salary',
        'Payment',
        'The monthly gross salary is ₹35,000 before deductions.',
        'Is ₹35,000 the amount before or after deductions?',
        '₹35,000 என்பது பிடித்தத்திற்கு முன்பா, பின்பா?',
        '₹35,000 कटौती से पहले है या बाद में?',
        '₹35,000 என்பது பிடித்தத்திற்கு முந்தைய சம்பளம்.',
        '₹35,000 कटौती से पहले का वेतन है।',
        'Which deductions affect take-home pay?',
      ),
      terms(
        'Probation',
        'Duration',
        'The first three months of work are a probation period.',
        'How long is probation?',
        'சோதனைக் காலம் எவ்வளவு?',
        'परिवीक्षा अवधि कितनी है?',
        'முதல் மூன்று மாதங்கள் சோதனைக் காலம்.',
        'पहले तीन महीने परिवीक्षा के हैं।',
        'Can the employer extend probation?',
      ),
      terms(
        'Notice',
        'Condition',
        'After probation either party may end employment by giving 30 days of written notice.',
        'What notice is needed after probation?',
        'சோதனைக் காலத்திற்குப் பின் எத்தனை நாட்கள் முன் அறிவிக்க வேண்டும்?',
        'परिवीक्षा के बाद कितने दिन का नोटिस देना होगा?',
        '30 நாட்களுக்கு முன் எழுத்தில் அறிவிக்க வேண்டும்.',
        '30 दिन पहले लिखित सूचना देनी होगी।',
        'Does the notice period apply during probation?',
      ),
    ],
    [
      terms(
        'Principal',
        'Payment',
        'The borrower receives ₹90,000 as the loan principal.',
        'How much principal do you borrow?',
        'கடன் அசல் எவ்வளவு?',
        'मूलधन कितना है?',
        'அசல் ₹90,000.',
        'मूलधन ₹90,000 है।',
        'Does the lender deduct any fees before disbursement?',
      ),
      terms(
        'Interest and repayment',
        'Duration',
        'The borrower repays the principal in twelve monthly payments plus simple interest of 8% per year on the outstanding principal.',
        'How is the interest calculated and how long are repayments?',
        'வட்டி எப்படி கணக்கிடப்படும்? எத்தனை மாதங்கள் செலுத்த வேண்டும்?',
        'ब्याज कैसे लगेगा और कितने महीनों तक भुगतान करना है?',
        '12 மாதங்களுக்கு மீதமுள்ள அசல் மீது ஆண்டுக்கு 8% தனி வட்டி.',
        '12 महीनों तक बकाया मूलधन पर सालाना 8% साधारण ब्याज।',
        'Can I see the full repayment schedule in rupees?',
      ),
      terms(
        'Late payment',
        'Penalty',
        'A payment more than seven days late incurs a ₹200 fee.',
        'What triggers the ₹200 fee?',
        '₹200 கட்டணம் எப்போது வரும்?',
        '₹200 का शुल्क कब लगेगा?',
        'ஏழு நாட்களுக்கு மேல் தாமதமானால் ₹200 கட்டணம்.',
        'सात दिन से ज़्यादा देर होने पर ₹200 शुल्क लगेगा।',
        'Is the fee charged once or repeatedly?',
      ),
    ],
    [
      terms(
        'Refund',
        'Payment',
        'The supplier will refund ₹24,000 within 10 days after the goods are returned.',
        'What must happen before the refund period starts?',
        'எப்போது பணம் திரும்பப் பெறும் காலம் தொடங்கும்?',
        'पैसे लौटाने की अवधि कब शुरू होती है?',
        'பொருட்கள் திரும்பிய பிறகு 10 நாட்களுக்குள் ₹24,000 திருப்பித் தர வேண்டும்.',
        'सामान लौटाने के बाद 10 दिनों में ₹24,000 मिलेंगे।',
        'What proves the date the supplier received the goods?',
      ),
      terms(
        'Release',
        'Waiver',
        'Only the dispute about invoice A17 is closed after the refund clears.',
        'Which dispute closes and when?',
        'எந்தத் தகராறு எப்போது முடியும்?',
        'कौन सा विवाद कब खत्म होगा?',
        'பணம் வந்த பின் A17 பில் குறித்த தகராறு மட்டும் முடியும்.',
        'पैसे मिलने के बाद केवल बिल A17 का विवाद बंद होगा।',
        'What happens to claims about other invoices?',
      ),
    ],
    wage,
  ]
  return makeReview(
    {
      sample: id,
      title: library[id][0],
      kind: library[id][0],
      pages: 1,
      clauses: sets[id].map((c, i) => ({ ...c, id: String(i + 1) })),
    },
    lang,
  )
}
export function sampleDiff(left: Review, right: Review): Pair[] {
  return left.clauses.map((before, i) => {
    const after = right.clauses[i]
    return {
      before,
      after,
      state: after.quote === before.quote ? 'Unchanged' : 'Changed',
      summary: before.plain + ' → ' + after.plain,
    }
  })
}
