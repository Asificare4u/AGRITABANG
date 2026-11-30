import React from "react";
import "./login-about.css";

// "What is AgriTabang" panel for the login page.
export default function LoginAbout() {
  return (
    <section className="about-panel" aria-label="About AgriTabang">
      <h2 className="about-title">What is <em>AgriTabang</em>?</h2>
      <p className="about-text">
        AgriTabang is a Farmer Profiling and Assistance Management System for Barangay Lindaban,
        Manolo Fortich, Bukidnon. It helps the Barangay Agricultural Technician Managing Agricultural Network and the
        Association President keep farmer profiles, crop registrations and harvest records in one place, check who
        qualifies, and give out assistance fairly and openly.
      </p>
      <ul className="about-points">
        <li><i className="fa-solid fa-id-card"></i> Farmer profiling</li>
        <li><i className="fa-solid fa-seedling"></i> Crops &amp; harvest records</li>
        <li><i className="fa-solid fa-hand-holding-dollar"></i> Fair assistance</li>
      </ul>
    </section>
  );
}
