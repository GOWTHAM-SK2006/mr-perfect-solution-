-- =============================================================================
-- MR. PERFECT CARE — Initial Reference & Seed Data (V2)
-- Only official company data, roles, categories, and initial product catalogue.
-- Zero fake customers, zero fake complaints, zero invented specs/prices.
-- =============================================================================

INSERT INTO roles (id, name, description) VALUES
    ('11111111-1111-1111-1111-111111111101', 'CUSTOMER', 'Registered customer who submits and tracks service complaints'),
    ('11111111-1111-1111-1111-111111111102', 'ADMIN', 'Company administrator with full platform control'),
    ('11111111-1111-1111-1111-111111111103', 'TECHNICIAN', 'Field service technician managing assigned jobs');

INSERT INTO product_categories (id, name, slug, description, display_order, is_active) VALUES
    ('22222222-2222-2222-2222-222222222101', 'CCTV Camera Systems', 'cctv-camera-systems', 'Complete commercial and residential CCTV surveillance solutions', 1, TRUE),
    ('22222222-2222-2222-2222-222222222102', 'WiFi Cameras', 'wifi-cameras', 'Indoor, outdoor, and solar-powered wireless cameras', 2, TRUE),
    ('22222222-2222-2222-2222-222222222103', 'IP Cameras', 'ip-cameras', 'Networked HD/4MP IP surveillance cameras and NVR systems', 3, TRUE),
    ('22222222-2222-2222-2222-222222222104', 'Home Automation', 'home-automation', 'Smart lighting, curtain, gate, smart switch, and lock automation', 4, TRUE),
    ('22222222-2222-2222-2222-222222222105', 'Alarm Monitoring Systems', 'alarm-monitoring-systems', 'Wired/wireless intruder alarms and fire alarm systems', 5, TRUE),
    ('22222222-2222-2222-2222-222222222106', 'Door Access Control', 'door-access-control', 'Electronic door lock and access control systems', 6, TRUE),
    ('22222222-2222-2222-2222-222222222107', 'Biometric Systems', 'biometric-systems', 'Fingerprint and face recognition attendance & access systems', 7, TRUE),
    ('22222222-2222-2222-2222-222222222108', 'EPABX Systems', 'epabx-systems', 'Enterprise intercom, IP-PBX, and IP phone solutions', 8, TRUE),
    ('22222222-2222-2222-2222-222222222109', 'Video Door Phone Systems', 'video-door-phone-systems', 'Visitor verification video door phone systems', 9, TRUE),
    ('22222222-2222-2222-2222-222222222110', 'Solar Panel Systems', 'solar-panel-systems', 'Residential and commercial solar power installations', 10, TRUE),
    ('22222222-2222-2222-2222-222222222111', 'Networking Solutions', 'networking-solutions', 'PoE switches, structured LAN cabling, and network setups', 11, TRUE),
    ('22222222-2222-2222-2222-222222222112', 'Accessories & Cabling', 'accessories-cabling', 'Enclosures, junction boxes, connectors, and cabling accessories', 12, TRUE),
    ('22222222-2222-2222-2222-222222222113', 'Installation & Configuration Services', 'installation-configuration-services', 'Site installation, cabling, PoE/NVR configuration, and maintenance services', 13, TRUE);

-- Initial Seed Products & Invoice Service Items (from prompt specification)
-- Warranty duration is deliberately left NULL until configured per product or purchase record by Admin.
INSERT INTO products (id, category_id, name, model_number, description, item_type, default_warranty_months, requires_serial_number, is_active) VALUES
    ('33333333-3333-3333-3333-333333333101', '22222222-2222-2222-2222-222222222103', 'CP Plus 32 Channel NVR', NULL, '32 Channel Network Video Recorder for IP camera surveillance setups', 'PRODUCT', NULL, TRUE, TRUE),
    ('33333333-3333-3333-3333-333333333102', '22222222-2222-2222-2222-222222222111', '8 Port PoE', NULL, '8-Port Power over Ethernet network switch for IP cameras', 'PRODUCT', NULL, TRUE, TRUE),
    ('33333333-3333-3333-3333-333333333103', '22222222-2222-2222-2222-222222222111', 'LAN Cable – CP Plus Copper Cable', NULL, 'CP Plus Copper LAN Cable for IP camera and network connectivity', 'PRODUCT', NULL, FALSE, TRUE),
    ('33333333-3333-3333-3333-333333333104', '22222222-2222-2222-2222-222222222112', 'PoE Box', NULL, 'Protective PoE junction enclosure box', 'PRODUCT', NULL, FALSE, TRUE),
    ('33333333-3333-3333-3333-333333333105', '22222222-2222-2222-2222-222222222103', 'CP Plus 4MP IP Camera Bullet (Colour + Mic)', NULL, '4MP Bullet IP Camera with full-colour support and built-in microphone', 'PRODUCT', NULL, TRUE, TRUE),
    ('33333333-3333-3333-3333-333333333106', '22222222-2222-2222-2222-222222222103', 'CP Plus 4MP IP Camera Dome (Colour with Audio)', NULL, '4MP Dome IP Camera with full-colour support and audio', 'PRODUCT', NULL, TRUE, TRUE),
    ('33333333-3333-3333-3333-333333333107', '22222222-2222-2222-2222-222222222112', 'PVC Heavy Box', NULL, 'Heavy-duty weather-resistant PVC enclosure box', 'PRODUCT', NULL, FALSE, TRUE),
    ('33333333-3333-3333-3333-333333333108', '22222222-2222-2222-2222-222222222113', 'Cable Laying Charge', NULL, 'On-site structured surveillance and network cable laying service', 'SERVICE', NULL, FALSE, TRUE),
    ('33333333-3333-3333-3333-333333333109', '22222222-2222-2222-2222-222222222113', 'Camera Fixing Charge', NULL, 'Physical mounting and alignment service for surveillance cameras', 'SERVICE', NULL, FALSE, TRUE),
    ('33333333-3333-3333-3333-333333333110', '22222222-2222-2222-2222-222222222113', 'PoE Configuration', NULL, 'PoE switch setup, port allocation, and power verification service', 'SERVICE', NULL, FALSE, TRUE),
    ('33333333-3333-3333-3333-333333333111', '22222222-2222-2222-2222-222222222113', 'NVR Configuration', NULL, 'NVR recording setup, storage configuration, and mobile viewing configuration', 'SERVICE', NULL, FALSE, TRUE),
    ('33333333-3333-3333-3333-333333333112', '22222222-2222-2222-2222-222222222113', 'LAN to HDMI Connector Charges', NULL, 'LAN to HDMI extender / connector installation and testing service', 'SERVICE', NULL, FALSE, TRUE);

-- Official Company Contact & Platform Settings (sourced from https://mrperfectsolutions.in/)
INSERT INTO admin_settings (setting_key, setting_value, category, description, is_public) VALUES
    ('company_name', 'Mr. Perfect Solutions', 'COMPANY', 'Official Company Name', TRUE),
    ('platform_name', 'MR. PERFECT CARE', 'COMPANY', 'Customer Support Platform Name', TRUE),
    ('official_website', 'https://mrperfectsolutions.in/', 'COMPANY', 'Official Corporate Website URL', TRUE),
    ('support_email', 'mrperfectsolutions@gmail.com', 'CONTACT', 'Official Support Email Address', TRUE),
    ('business_hours', '9:00 AM to 7:00 PM (Mon - Sat)', 'CONTACT', 'Official Support Business Hours', TRUE),
    ('chennai_office_label', 'Chennai Office', 'CONTACT', 'Primary Chennai Office Label', TRUE),
    ('chennai_office_address', '2nd Floor, Mars Venue, Velachery Main Road, Medavakkam, Land Mark: Above Repco Bank, Kanchipuram, Tamilnadu - 600100', 'CONTACT', 'Published Chennai Office Address', TRUE),
    ('chennai_office_phone', '+91 7200208420', 'CONTACT', 'Published Chennai Office Contact Number', TRUE),
    ('chennai_branch_label', 'Chennai Service Center (Perumbakkam)', 'CONTACT', 'Secondary Chennai Branch Label', TRUE),
    ('chennai_branch_address', '61/2, Erikarai Street, Jalladianpet, Perumbakkam, Chennai - 600100', 'CONTACT', 'Secondary Chennai Branch Address', TRUE),
    ('chennai_head_office_address', '49, Vellalar Street, 2nd Floor, Medavakkam Main Road, Adambakkam, Chennai - 600088', 'CONTACT', 'Published Chennai Head Office Address', TRUE),
    ('chennai_head_office_phone', '+91 72007 99326', 'CONTACT', 'Published Chennai Head Office Phone', TRUE),
    ('hyderabad_office_label', 'Hyderabad Office', 'CONTACT', 'Hyderabad Office Label', TRUE),
    ('hyderabad_office_address', 'H.no: 6-3-2013, Plot No : 508, NGOs colony, Vanasthalipuram, Hyderabad - 500070', 'CONTACT', 'Published Hyderabad Office Address', TRUE),
    ('hyderabad_office_phone', '+91 8500053232', 'CONTACT', 'Published Hyderabad Office Contact Number', TRUE),
    ('sla_pending_hours', '24', 'OPERATIONS', 'Hours before unaddressed complaint triggers SLA alert', FALSE),
    ('whatsapp_future_enabled', 'false', 'INTEGRATIONS', 'Reserved flag for future official WhatsApp Business API integration (inactive)', FALSE);

