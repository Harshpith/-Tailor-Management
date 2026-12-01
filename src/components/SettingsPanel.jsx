
import { useState } from "react";
import {
  Settings,
  Scissors,
  Ruler,
  CheckCircle2,
} from "lucide-react";

function SettingsPanel() {
  const defaultSettings = {
    businessName: "THREAD & NEEDLE",
    phone: "",
    email: "",
    address: "",
  };

  const [formData, setFormData] = useState(() => {
    try {
      const savedSettings = localStorage.getItem(
        "thread-and-needle-settings"
      );

      return savedSettings
        ? { ...defaultSettings, ...JSON.parse(savedSettings) }
        : defaultSettings;
    } catch {
      return defaultSettings;
    }
  });

  const [saveMessage, setSaveMessage] = useState("");

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));

    setSaveMessage("");
  }

  function handleSave(event) {
    event.preventDefault();

    try {
      localStorage.setItem(
        "thread-and-needle-settings",
        JSON.stringify(formData)
      );
      setSaveMessage("Business settings saved in this browser.");
    } catch {
      setSaveMessage(
        "Unable to save settings. Please check your browser storage settings."
      );
    }
  }

  function handleReset() {
    setFormData(defaultSettings);

    try {
      localStorage.removeItem("thread-and-needle-settings");
      setSaveMessage("Business settings have been reset.");
    } catch {
      setSaveMessage("Unable to reset settings in this browser.");
    }
  }

  return (
    <section className="settings-page">
      <div className="settings-intro">
        <div>
          <span className="panel-kicker">WORKSPACE PREFERENCES</span>
          <h2>Settings</h2>
          <p>
            Manage your shop information and review the system defaults
            used throughout Thread & Needle.
          </p>
        </div>

        <div className="settings-intro-icon">
          <Settings size={24} />
        </div>
      </div>

      <form className="settings-form" onSubmit={handleSave}>
        <section className="panel settings-card">
          <div className="settings-card-heading">
            <div className="settings-card-icon">
              <Scissors size={19} />
            </div>
            <div>
              <h3>Business Profile</h3>
              <p>Basic information displayed for your tailoring business.</p>
            </div>
          </div>

          <div className="settings-fields-grid">
            <label className="settings-field">
              <span>Business name</span>
              <input
                type="text"
                name="businessName"
                value={formData.businessName}
                onChange={handleChange}
                placeholder="Enter your business name"
                required
                maxLength={80}
              />
            </label>

            <label className="settings-field">
              <span>Business phone</span>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="Enter contact number"
                maxLength={20}
              />
            </label>

            <label className="settings-field">
              <span>Business email</span>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter business email"
                maxLength={120}
              />
            </label>

            <label className="settings-field settings-field-full">
              <span>Business address</span>
              <textarea
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="Enter your shop address"
                rows={3}
                maxLength={300}
              />
            </label>
          </div>

          <div className="settings-form-actions">
            <button className="primary-button" type="submit">
              Save Changes
            </button>

            <button
              className="secondary-button"
              type="button"
              onClick={handleReset}
            >
              Reset
            </button>
          </div>

          {saveMessage && (
            <p className="settings-save-message" role="status">
              <CheckCircle2 size={16} />
              {saveMessage}
            </p>
          )}
        </section>
      </form>

      <section className="panel settings-card settings-preferences-card">
        <div className="settings-card-heading">
          <div className="settings-card-icon">
            <Ruler size={19} />
          </div>
          <div>
            <h3>System Preferences</h3>
            <p>These defaults match the current tailoring workflow.</p>
          </div>
        </div>

        <div className="settings-preference-list">
          <div className="settings-preference-row">
            <div>
              <strong>Measurement units</strong>
              <span>Measurements are recorded in both supported units.</span>
            </div>
            <span className="settings-value">Inches + cm</span>
          </div>

          <div className="settings-preference-row">
            <div>
              <strong>Currency</strong>
              <span>Prices and order values use Indian Rupees.</span>
            </div>
            <span className="settings-value">INR (₹)</span>
          </div>

          <div className="settings-preference-row">
            <div>
              <strong>Operational data</strong>
              <span>
                Customer, measurement, and order records use the MongoDB database.
              </span>
            </div>
            <span className="settings-value">MongoDB</span>
          </div>
        </div>
      </section>

      <div className="settings-note">
        <strong>About local settings</strong>
        <p>
          Business profile details on this page are saved in this browser
          only. They are not uploaded to MongoDB or shared with other devices.
        </p>
      </div>
    </section>
  );
}

export default SettingsPanel;
