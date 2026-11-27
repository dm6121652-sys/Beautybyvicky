import React from 'react';

const services = [
  {
    title: "Bridal Glam",
    price: "From ₦50,000",
    description: "Flawless, long-lasting makeup tailored for your special day. Includes a full consultation, skin prep, and premium lashes.",
    image: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?q=80&w=800&auto=format&fit=crop"
  },
  {
    title: "Soft Glam",
    price: "From ₦30,000",
    description: "A beautifully blended, radiant look perfect for events, photoshoots, or date nights. Enhances your features without feeling heavy.",
    image: "https://images.unsplash.com/photo-1512496015851-a1cbfc38d011?q=80&w=800&auto=format&fit=crop"
  },
  {
    title: "Editorial & Creative",
    price: "Custom",
    description: "Bold, artistic makeup for fashion shoots and creative projects. Designed to look striking on camera under professional lighting.",
    image: "https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?q=80&w=800&auto=format&fit=crop"
  },
  {
    title: "Home Service",
    price: "From ₦70,000",
    description: "Premium makeup artistry brought to your location. The final amount may vary depending on distance, timing, and any additional logistics.",
    image: "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?q=80&w=800&auto=format&fit=crop"
  }
];

export { services as defaultServices }

export default function Services({ services: managedServices = services, onBook }) {
  return (
    <div id="services" className="min-h-screen w-full bg-[#FDFBF7] py-24 px-8 flex flex-col items-center justify-center">
      <div className="max-w-7xl mx-auto w-full">
        
        <div className="text-center mb-16">
          <h2 className="text-[10px] tracking-[0.3em] font-sans uppercase mb-4 text-[#8C7A70]">What We Offer</h2>
          <h1 className="text-4xl md:text-5xl font-serif font-bold text-[#3A2A20]">Our Services</h1>
        </div>

        <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-8">
          {managedServices.map((service, index) => (
            <div key={index} className="flex min-h-[500px] flex-col rounded-3xl bg-white p-6 shadow-sm transition-shadow duration-300 hover:shadow-md">
              <div className="relative mb-6 h-[240px] w-full overflow-hidden rounded-2xl">
                <img 
                  src={service.image} 
                  alt={service.title}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                  onError={event => {
                    const original = service.originalImage
                    if (original && event.currentTarget.src !== original) event.currentTarget.src = original
                  }}
                />
              </div>
              
              <div className="mb-4 flex min-h-[52px] items-start justify-between gap-4">
                <h3 className="max-w-[65%] text-xl font-serif font-semibold leading-tight text-[#3A2A20]">{service.title}</h3>
                {service.price && <span className="pt-1 text-right text-xs font-bold leading-tight text-[#a35f65]">{service.price}</span>}
              </div>
              
              <p className="font-sans text-[13px] leading-relaxed text-[#8C7A70] mb-8 flex-grow">
                {service.description}
              </p>
              
              <button onClick={() => onBook?.(service.title)} className="mt-auto w-full rounded-full bg-[#3A2A20] py-3 text-[10px] font-sans tracking-widest uppercase text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[#5a4032] hover:shadow-md">
                Book This Service
              </button>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}

