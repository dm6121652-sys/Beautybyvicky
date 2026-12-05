import React, { useState } from 'react';

const aboutImages = [
  "SaveClip.App_650764510_18072472298542474_3037681809508420382_n.jpg",
  "SaveClip.App_649437419_18072472262542474_362457672412877832_n.jpg",
  "SaveClip.App_649594978_18072472310542474_5746388519295994587_n.jpg",
  "SaveClip.App_649513764_18072472274542474_4793150705997754731_n.jpg"
];

export default function About() {
  const [currentImg, setCurrentImg] = useState(0);

  const nextImage = () => {
    setCurrentImg((prev) => (prev + 1) % aboutImages.length);
  };

  const prevImage = () => {
    setCurrentImg((prev) => (prev - 1 + aboutImages.length) % aboutImages.length);
  };

  return (
    <div id="about" className="min-h-screen flex items-center justify-center py-20 px-8" style={{ backgroundColor: '#FDFBF7' }}>
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-12 items-center">

        {/* Left Text Content */}
        <div className="text-[#3A2A20] pr-8">
          <h2 className="text-4xl md:text-5xl font-serif font-bold mb-6 leading-tight">
            About Beauty<br />by Vicky
          </h2>

          <div className="space-y-5 font-sans text-[13px] leading-relaxed text-[#8C7A70]">
            <p>
              Beauty by Vicky is a professional makeup artistry and beauty brand dedicated to enhancing women’s natural beauty through creativity, expertise and personalised service
            </p>
            <p>
              Led by Victoria, a professional makeup artist and hairstylist with over 7 years of industry experience, the brand specialises in creating beautiful, timeless looks ranging from soft, radiant glam to sophisticated bridal makeup.
            </p>
            <p>
              At Beauty by Vicky, we believe beauty is personal. Every woman has unique features, preferences and a sense of style, and our approach is centred on understanding these details to create looks that complement her individuality.
            </p>
            <p>
              Beyond the finished look, we are committed to providing a thoughtful and comfortable beauty experience, ensuring every client feels confident, beautiful and authentically herself.
            </p>
          </div>

          <a href="#booking" className="inline-block mt-10 bg-white text-[#3A2A20] border border-gray-200 px-6 py-3 rounded-full text-[10px] font-sans tracking-widest uppercase hover:bg-gray-50 transition-colors shadow-sm">
            Book Now
          </a>

        </div>

        {/* Right Image Carousel */}
        <div className="relative h-[500px] w-full rounded-2xl overflow-hidden shadow-xl">
          {aboutImages.map((src, index) => (
            <img
              key={index}
              src={src}
              alt="About Vicky"
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ease-in-out ${
                index === currentImg ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ))}

          {/* Controls */}
          <div className="absolute right-6 top-1/2 -translate-y-1/2 flex flex-col gap-3">
            <button
              onClick={prevImage}
              className="w-8 h-8 rounded-full border border-white/50 text-white flex items-center justify-center hover:bg-white/20 transition backdrop-blur-sm"
              aria-label="Previous image"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M18 15L12 9L6 15" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <button
              onClick={nextImage}
              className="w-8 h-8 rounded-full border border-white/50 text-white flex items-center justify-center hover:bg-white/20 transition backdrop-blur-sm"
              aria-label="Next image"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M6 9L12 15L18 9" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
