export interface StretchExercise {
  id: string;
  areaEn: string;
  areaBn: string;
  titleEn: string;
  titleBn: string;
  descEn: string;
  descBn: string;
  seconds: number;
}

export const STRETCH_EXERCISES: StretchExercise[] = [
  {
    id: 'neck',
    areaEn: 'Neck',
    areaBn: 'ঘাড়',
    titleEn: 'Slow side tilt',
    titleBn: 'ধীরে পাশে কাত করা',
    descEn: 'Gently tilt your right ear toward your right shoulder for 15s, then switch sides.',
    descBn: 'ডান কান ধীরে ডান কাঁধের দিকে ১৫ সেকেন্ড কাত করুন, এরপর বাম পাশে একইভাবে করুন।',
    seconds: 30,
  },
  {
    id: 'shoulders',
    areaEn: 'Shoulders',
    areaBn: 'কাঁধ',
    titleEn: 'Shoulder rolls',
    titleBn: 'কাঁধ ঘোরানো',
    descEn: 'Lift both shoulders up, roll them back in wide smooth circles 8 times, then reverse.',
    descBn: 'উভয় কাঁধ উপরে তুলে পিছনের দিকে ৮ বার বড় বৃত্তাকারে ঘোরান, এরপর উল্টো দিকে করুন।',
    seconds: 30,
  },
  {
    id: 'wrists',
    areaEn: 'Wrists',
    areaBn: 'কবজি',
    titleEn: 'Forearm flexor stretch',
    titleBn: 'কবজি ও হাতের স্ট্রেচ',
    descEn: 'Extend one arm forward with palm up, gently pull fingers down for 15s per hand.',
    descBn: 'এক হাত সামনে সোজা রেখে তালু উপরের দিকে করুন এবং আঙুলগুলো আলতো করে নিচে টানুন।',
    seconds: 30,
  },
  {
    id: 'back',
    areaEn: 'Back',
    areaBn: 'পিঠ',
    titleEn: 'Seated spinal twist',
    titleBn: 'বসে মেরুদণ্ড ঘোরানো',
    descEn: 'Sit tall, place your right hand on your left knee, and gently look over your left shoulder.',
    descBn: 'সোজা হয়ে বসুন, ডান হাত বাম হাঁটুতে রেখে ধীরে বাম কাঁধের উপর দিয়ে পিছনে তাকান।',
    seconds: 30,
  },
];

export interface HealthTip {
  id: string;
  categoryEn: string;
  categoryBn: string;
  textEn: string;
  textBn: string;
}

export const HEALTH_TIPS: HealthTip[] = [
  {
    id: 'tip-1',
    categoryEn: 'Posture',
    categoryBn: 'ভঙ্গি',
    textEn: 'Keep the top of your monitor at or slightly below eye level so your neck stays neutral.',
    textBn: 'মনিটরের উপরের অংশ চোখের সমান বা সামান্য নিচে রাখুন যাতে ঘাড় স্বাভাবিক অবস্থায় থাকে।',
  },
  {
    id: 'tip-2',
    categoryEn: 'Hydration',
    categoryBn: 'হাইড্রেশন',
    textEn: 'Keep a water bottle within arm’s reach; visual cues increase daily intake without extra effort.',
    textBn: 'হাতের নাগালে একটি পানির বোতল রাখুন; সামনে থাকলে মনে করে পানি খাওয়া সহজ হয়।',
  },
  {
    id: 'tip-3',
    categoryEn: 'Vision',
    categoryBn: 'চোখ',
    textEn: 'Blinking slows down by nearly half when reading screens. Close your eyes gently for 5 seconds every hour.',
    textBn: 'স্ক্রিনে তাকিয়ে থাকলে চোখের পলক ফেলা কমে যায়। প্রতি ঘণ্টায় ৫ সেকেন্ড চোখ বন্ধ করে বিশ্রাম নিন।',
  },
  {
    id: 'tip-4',
    categoryEn: 'Movement',
    categoryBn: 'নড়াচড়া',
    textEn: 'Even a 90-second walk around the room refreshes leg circulation and sharpens focus.',
    textBn: 'ঘরে মাত্র ৯০ সেকেন্ড হাঁটলেও পায়ের রক্তসঞ্চালন বাড়ে এবং মনোযোগ সতেজ হয়।',
  },
  {
    id: 'tip-5',
    categoryEn: 'Wrists',
    categoryBn: 'কবজি',
    textEn: 'Keep your wrists flat while typing—avoid resting them sharply on the hard edge of your desk.',
    textBn: 'টাইপ করার সময় কবজি সমতল রাখুন এবং ডেস্কের শক্ত কিনারায় চাপ দিয়ে রাখবেন না।',
  },
  {
    id: 'tip-6',
    categoryEn: 'Breathing',
    categoryBn: 'শ্বাসপ্রশ্বাস',
    textEn: 'Try three slow 4-second inhales and 6-second exhales before starting your next deep-focus block.',
    textBn: 'পরবর্তী কাজের ধাপ শুরুর আগে ৩ বার ধীরে ৪ সেকেন্ড শ্বাস নিন ও ৬ সেকেন্ডে ছাড়ুন।',
  },
  {
    id: 'tip-7',
    categoryEn: 'Lighting',
    categoryBn: 'আলো',
    textEn: 'Match your screen brightness to the room around you to prevent subtle eye fatigue by late afternoon.',
    textBn: 'বিকেলের দিকে চোখের ক্লান্তি কমাতে স্ক্রিনের উজ্জ্বলতা ঘরের আলোর সাথে সামঞ্জস্য রাখুন।',
  },
  {
    id: 'tip-8',
    categoryEn: 'Routine',
    categoryBn: 'রুটিন',
    textEn: 'Take your calls while standing when you do not need to share your screen or type notes.',
    textBn: 'স্ক্রিন শেয়ার বা নোট লেখার প্রয়োজন না থাকলে ফোনে কথা বলার সময় দাঁড়িয়ে হাঁটুন।',
  },
];
