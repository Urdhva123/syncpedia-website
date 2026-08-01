export function ComparisonSection() {
  return (
    <section className="section comparison-section" id="compare">
      <div className="section-heading centered reveal visible">
        <p className="script-label">Comparison</p>
        <h2>Why Syncpedia outshines the rest</h2>
        <p>Every lesson is hands-on, mentor-led, and built for real careers.</p>
      </div>
      <div className="compare-grid">
        <article className="compare-card competitor reveal visible">
          <h3>Typical Platform</h3>
          <ul>
            <li>Complex setup and confusing pathways</li>
            <li>Limited, one-size-fits-all learning</li>
            <li>Extra charges for essential features</li>
            <li>Certificates sold separately</li>
            <li>Generic content with little guidance</li>
            <li>Passive videos and low interaction</li>
            <li>Slow or unavailable support</li>
          </ul>
        </article>
        <article className="compare-card syncpedia reveal visible">
          <h3>Syncpedia</h3>
          <ul>
            <li>Start in minutes with no setup</li>
            <li>Connect with learners worldwide</li>
            <li>Clear plans with no hidden fees</li>
            <li>Certificates included with pathways</li>
            <li>Practical courses built by experts</li>
            <li>Projects, live sessions, and community</li>
            <li>A responsive learner support team</li>
          </ul>
        </article>
      </div>
    </section>
  );
}
