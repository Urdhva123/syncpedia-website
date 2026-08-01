import Image from "next/image";

type Chip = { greet: string; className: string; src: string };

const ROW_ONE: Chip[] = [
  { greet: "You got this", className: "blue-bg", src: "/assets/students/01-b-karthikeya-student.png" },
  { greet: "Keep going", className: "yellow-bg", src: "/assets/students/12-kunnuru-druthi-lady-student.png" },
  { greet: "Dream big", className: "green-bg", src: "/assets/students/03-c-akash-student1.png" },
  { greet: "Stay curious", className: "brown-bg", src: "/assets/students/16-m-shivani-lady-student.png" },
  { greet: "Build boldly", className: "green-bg", src: "/assets/students/06-dileep-student.png" },
  { greet: "Learn daily", className: "orange-bg", src: "/assets/students/17-mallika-lady-student1.png" },
];

const ROW_TWO: Chip[] = [
  { greet: "Level up", className: "orange-bg", src: "/assets/students/02-bhanu-student.png" },
  { greet: "Ship it", className: "green-bg", src: "/assets/students/20-pavan-kumar-students.png" },
  { greet: "Never quit", className: "yellow-bg", src: "/assets/students/24-sai-kiran-student.png" },
  { greet: "Be unstoppable", className: "blue-bg", src: "/assets/students/27-sk-irfan-student.png" },
  { greet: "Grow every day", className: "orange-bg", src: "/assets/students/30-viswesh-student.png" },
  { greet: "Future ready", className: "blue-bg", src: "/assets/students/32-yokshith-student1.png" },
];

function MarqueeRow({ items, reverse }: { items: Chip[]; reverse?: boolean }) {
  const loop = [...items, ...items];
  return (
    <div className={`greeting-marquee marquee${reverse ? " reverse" : ""}`}>
      <div className={`marquee-track greetings ${reverse ? "row-two" : "row-one"}`}>
        {loop.map((item, i) => (
          <span key={`${item.src}-${i}`} className={`greet-pill ${item.className}`}>
            <span className="avatar-chip">
              <Image src={item.src} alt="" width={48} height={48} />
            </span>
            <span className="greet-text">{item.greet}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** Compact global strip — sits above quality like the Mocco reference. */
export function GlobalLearners() {
  return (
    <section className="global-section global-section-pro" aria-label="Learner encouragement">
      <MarqueeRow items={ROW_ONE} />
      <MarqueeRow items={ROW_TWO} reverse />
    </section>
  );
}
