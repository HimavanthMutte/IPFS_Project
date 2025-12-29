"use client";

export const initCyberAnimations = () => {
  if (typeof window === "undefined") return;

  // Glitch effect on page load for key metrics
  const glitchElements = document.querySelectorAll(".glitch-on-load");
  glitchElements.forEach((el, index) => {
    setTimeout(() => {
      el.classList.add("glitch-text");
      setTimeout(() => {
        el.classList.remove("glitch-text");
      }, 300);
    }, index * 100);
  });

  // Stagger fade-in for cards
  const cards = document.querySelectorAll(".cyber-card");
  cards.forEach((card, index) => {
    (card as HTMLElement).style.animationDelay = `${index * 0.1}s`;
    card.classList.add("fade-in-up");
  });

  // Scan line effect on inputs
  const inputs = document.querySelectorAll(".cyber-input");
  inputs.forEach((input) => {
    input.addEventListener("focus", (e) => {
      const target = e.target as HTMLElement;
      target.style.animation = "drawBorder 0.5s ease forwards";
    });
  });

  // Pulse effect on active buttons
  const buttons = document.querySelectorAll(".cyber-button");
  buttons.forEach((button) => {
    button.addEventListener("click", function (this: HTMLElement) {
      this.style.transform = "scale(0.95)";
      setTimeout(() => {
        this.style.transform = "";
      }, 150);
    });
  });

  // Data stream effect on dividers
  const dividers = document.querySelectorAll(".cyber-divider");
  dividers.forEach((divider) => {
    const stream = document.createElement("div");
    stream.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 2px;
      background: linear-gradient(90deg, transparent, var(--cyber-primary), transparent);
      animation: dataStream 2s linear infinite;
    `;
    divider.appendChild(stream);
  });
};

export const createParticleField = (container: HTMLElement) => {
  if (typeof window === "undefined") return;
  
  const particleCount = 50;
  for (let i = 0; i < particleCount; i++) {
    const particle = document.createElement("div");
    const randomX = Math.random() * 100 - 50;
    const randomDelay = Math.random() * 10 + 10;
    particle.style.cssText = `
      position: absolute;
      width: 2px;
      height: 2px;
      background: var(--cyber-primary);
      border-radius: 50%;
      opacity: ${Math.random() * 0.5 + 0.2};
      left: ${Math.random() * 100}%;
      top: ${Math.random() * 100}%;
      animation: float ${randomDelay}s linear infinite;
      box-shadow: 0 0 4px var(--cyber-primary);
    `;
    particle.setAttribute("data-x", randomX.toString());
    container.appendChild(particle);
  }
};

export const injectFloatAnimation = () => {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  
  // Check if animation already exists
  if (document.getElementById("float-animation-style")) return;
  
  const style = document.createElement("style");
  style.id = "float-animation-style";
  style.textContent = `
    @keyframes float {
      0% {
        transform: translateY(0) translateX(0);
        opacity: 0.2;
      }
      50% {
        opacity: 0.8;
      }
      100% {
        transform: translateY(-100vh) translateX(var(--float-x, 0px));
        opacity: 0;
      }
    }
  `;
  document.head.appendChild(style);
};

