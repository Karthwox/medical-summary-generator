// A made-up example case for demo mode. It does not describe a real person.
export const MOCK_SUMMARY = {
    "title": "Your Medical Summary",
    "patient": {
        "name": "Priya Nair",
        "age": "34",
        "gender": "Female"
    },
    "oneLineSummary": "Your tiredness and breathlessness are most likely caused by low iron, which has left you with fewer healthy red blood cells (iron-deficiency anaemia). Iron tablets usually fix this over a few months.",
    "sections": [
        {
            "title": "What happened",
            "content": "<p>For about six weeks you have felt unusually <b>tired</b>, and you get <b>out of breath</b> climbing stairs. Your blood test shows that you have less <b>haemoglobin</b> than normal. Haemoglobin is the part of your red blood cells that carries oxygen around your body, so when it is low, your muscles get less oxygen and you tire easily.</p><p>Your iron stores are also low. Your body needs iron to make haemoglobin, so low iron is the most likely reason.</p>"
        },
        {
            "title": "Your medicines",
            "items": [
                {
                    "name": "Ferrous sulfate 325 mg",
                    "status": "Iron supplement",
                    "details": [
                        { "label": "Dose", "value": "One tablet a day" },
                        { "label": "What it does", "value": "Refills your body's iron so it can make healthy red blood cells again" }
                    ],
                    "rationale": "Your iron is low, so this replaces it. It works best on an empty stomach, but take it with food if it upsets your stomach. Avoid tea, coffee or milk within an hour of the tablet, because they reduce how much iron you absorb. It can turn your stools dark and may cause constipation."
                },
                {
                    "name": "Vitamin C 500 mg",
                    "status": "Helps iron absorption",
                    "details": [
                        { "label": "Dose", "value": "One tablet with the iron tablet" }
                    ],
                    "rationale": "Vitamin C helps your gut absorb more iron from the tablet."
                }
            ]
        },
        {
            "title": "Your test results",
            "items": [
                {
                    "name": "Haemoglobin",
                    "status": "Low",
                    "details": [
                        { "label": "Your result", "value": "9.8 g/dL" },
                        { "label": "Usual range (women)", "value": "12.0 to 15.5 g/dL" }
                    ],
                    "rationale": "This is the oxygen-carrying part of your blood. Yours is below the usual range, which explains the tiredness and breathlessness."
                },
                {
                    "name": "Ferritin",
                    "status": "Low",
                    "details": [
                        { "label": "Your result", "value": "8 ng/mL" },
                        { "label": "Usual range", "value": "15 to 150 ng/mL" }
                    ],
                    "rationale": "Ferritin shows how much iron your body has in storage. Yours is low, which points to low iron as the cause."
                },
                {
                    "name": "MCV (red cell size)",
                    "status": "Low",
                    "details": [
                        { "label": "Your result", "value": "72 fL" },
                        { "label": "Usual range", "value": "80 to 100 fL" }
                    ],
                    "rationale": "Your red blood cells are smaller than usual. This is typical when the body is short of iron."
                }
            ]
        },
        {
            "title": "Questions to ask your doctor",
            "content": "<ul><li>What is causing my low iron, and do we need to look for a reason?</li><li>When should I have my blood tested again to check the iron is working?</li><li>How long will I need to take the tablets?</li><li>Should I change anything in my diet?</li></ul>"
        }
    ],
    "redFlags": [
        "Chest pain, a racing heartbeat or fainting",
        "Blood in your stool or vomit, or black, sticky stools that look different from the usual darkening caused by iron",
        "Getting much more breathless than before, or breathless at rest",
        "Very heavy periods that are getting worse"
    ]
};
