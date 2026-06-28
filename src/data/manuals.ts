export interface ManualSection {
  title: string;
  content: string;
}

export interface ErrorCodeInfo {
  code: string;
  description: string;
  steps: string[];
}

export interface MachineManual {
  id: string;
  name: string;
  type: string;
  modelCode: string;
  image: string;
  description: string;
  safetyInstructions: string[];
  recommendedTools: string[];
  sections: ManualSection[];
  errorCodes: ErrorCodeInfo[];
}

export const MACHINERY_MANUALS: MachineManual[] = [
  {
    id: "volvo-fh16",
    name: "Volvo FH16 Lastbilsmotor",
    type: "D16K Euro 6 Dieselmotor",
    modelCode: "V-FH16-D16K",
    image: "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&q=80&w=800",
    description: "Teknisk verkstadshandbok för Volvo FH16 med D16K-motor (550, 650, 750 hk). Täcker Common Rail-bränslesystem, turbo, ventiler och avgasefterbehandling (SCR/DPF).",
    safetyInstructions: [
      "HÖGTRYCKSVARNING: Bränslesystemet (Common Rail) arbetar med extremt högt tryck (upp till 2400 bar). Öppna aldrig rör eller spridaranslutningar när motorn är igång eller direkt efter avstängning. Vänta minst 5 minuter.",
      "RISK FÖR BRÄNNSKADOR: Motorn och avgassystemet uppnår mycket höga temperaturer. Låt motorn svalna innan arbete påbörjas.",
      "Klämrisk vid arbete nära svänghjul eller remskivor. Säkra alltid startnyckeln så att obehörig start ej kan ske."
    ],
    recommendedTools: [
      "Volvos diagnosverktyg (Tech Tool / VOCOM)",
      "Hydraulisk tryckmätarsats för bränslesystem (max 10 bar lågtryck)",
      "Momentnyckel (intervall 10-150 Nm)",
      "Ventiljusteringsverktyg (bladmått 0.30mm in, 0.60mm ut)",
      "Skyddsglasögon och kemresistenta handskar"
    ],
    sections: [
      {
        title: "Bränslesystem (Common Rail D16K)",
        content: "Bränslesystemet består av en tankmonterad förpump, ett bränslefilterhus med förfilter och finfilter, en mekanisk kugghjulspump (lågtryck 5.5-6.5 bar), samt högtryckspumpen som matar common-rail-rampen. Trycket i rampen regleras av tryckregleringsventilen (PRV) placerad på rampens baksida. Vid felsökning av lågt bränsletryck under startförsök, kontrollera först att matartrycket efter filtren är minst 3.5 bar. Om trycket är lägre, byt bränslefilter och kontrollera luftventilationsventilen i filterhuvudet."
      },
      {
        title: "Ventiljustering och Spel",
        content: "Ventilerna måste justeras var 150 000 km eller enligt serviceintervall. Kall motor (max 30°C). Vrid motorn i rotationsriktningen med svänghjulsverktyget tills markeringen på kamaxeln står i linje med överfallets markering. Insugsventilens spel ska vara 0.30 mm ± 0.05 mm. Avgasventilens spel ska vara 0.60 mm ± 0.05 mm. Dra åt låsmuttrarna till 38 Nm efter justering."
      },
      {
        title: "Avgasefterbehandling (SCR, AdBlue & DPF)",
        content: "Euro 6-systemet består av en dieselpartikelfilter (DPF)-enhet och en SCR-katalysator med AdBlue-insprutning. AdBlue-doseringsventilen är monterad på avgasröret före SCR. Systemet kräver ett tryck på 5.0 bar i AdBlue-ledningen för att påbörja dosering. Om felkod relaterad till AdBlue-tryck uppstår, kontrollera först AdBlue-tanken (nivå och eventuell kristallisering) och testa sedan doseringspumpens inbyggda värmeelement, då kristaller ofta sätter igen ledningarna vid kyla."
      }
    ],
    errorCodes: [
      {
        code: "MID 128 PID 94",
        description: "Bränsletryck för lågt under startförsök.",
        steps: [
          "Anslut manuell tryckmätare på mätuttaget på bränslefilterhuset.",
          "Slå på tändningen och verifiera att den elektriska förpumpen går i 15 sekunder (trycket bör stiga till ca 1.5-2.0 bar).",
          "Kör motorn på startmotorn. Trycket måste uppgå till minst 3.5 bar. Om lägre, byt bränslefilter och rengör överströmningsventilen.",
          "Kontrollera om det finns luftbubblor i bränslet med ett genomskinligt teströr. Om bubblor finns, lokalisera läckage på sugsidan mellan tank och förpump."
        ]
      },
      {
        code: "MID 128 PSID 90",
        description: "SCR AdBlue-system fel (Utebliven dosering eller tryckfall).",
        steps: [
          "Kontrollera AdBlue-nivån i tanken och säkerställ att AdBlue-vätskan håller rätt koncentration (32.5% urea med refraktometer).",
          "Inspektera AdBlue-ledningar efter kristallisering eller fysiska veck.",
          "Genomför ett funktionstest av doseringspumpen via VOCOM Tech Tool för att verifiera att arbetstrycket når 5.0 bar.",
          "Rengör doseringsmunstycket i varmt vatten för att lösa upp eventuella ureakristaller."
        ]
      },
      {
        code: "MID 128 SID 1",
        description: "Spridare cylinder 1, elektriskt fel eller avbrott.",
        steps: [
          "Demontera ventilkåpan för att komma åt kabelmattan till spridarna.",
          "Mät resistansen över spridarspolen på cylinder 1. Normalt värde är mycket lågt (ca 0.5 - 1.5 Ohm).",
          "Kontrollera kabelskorna på spridaren. Dessa kan lossna eller drabbas av utmattning på grund av vibrationer och värmecykler. Efterdra skruvarna till 1.5 Nm.",
          "Kontrollera kabelskoningens genomföring i cylinderhuvudet efter oljeläckage som kan orsaka kortslutning i signalkabeln."
        ]
      }
    ]
  },
  {
    id: "husqvarna-430x",
    name: "Husqvarna Automower 430X",
    type: "Robotgräsklippare",
    modelCode: "H-AM-430X",
    image: "https://images.unsplash.com/photo-1597848212624-a19eb35e2651?auto=format&fit=crop&q=80&w=800",
    description: "Verkstadshandbok och felsökningsmanual för Husqvarna Automower 430X. Täcker slingsignaler, kretskort, hjulmotorer, batteri och laddstationer.",
    safetyInstructions: [
      "RISK FÖR SKÄRSKADOR: Klippknivarna är extremt vassa. Stäng alltid av klipparen med huvudströmbrytaren (SÄKERHETSNYCKELN) innan du utför arbete under klipparen.",
      "Använd skyddshandskar vid hantering av knivdisken eller byte av klippknivar.",
      "Utför aldrig service på klipparen eller laddstationen under pågående åskväder för att undvika överspänningsskador."
    ],
    recommendedTools: [
      "Husqvarna Autocheck serviceprogramvara",
      "Digital multimeter för slingresistansmätning",
      "Slingtestare (Boundary Wire Tracker) för att finna kabelbrott",
      "Torx-mejselsats (T20, T25, T30)",
      "Kontaktrengöringsspray och fint sandpapper"
    ],
    sections: [
      {
        title: "Slingsignaler och Laddstation",
        content: "Laddstationen sänder ut en kodad signal genom begränsningsslingan (A-signal) och guideslingorna (G-signaler). Färgindikeringen på laddstationens LED är avgörande vid felsökning: Fast grönt ljus indikerar godkänd slinga med bra resistans. Blinkande blått ljus betyder avbrott i begränsningsslingan. Blinkande gult ljus betyder avbrott i guideslingan. Fast rött ljus indikerar fel i laddstationens kretskort eller strömförsörjning. Slingans totala resistans bör ej överstiga 15 Ohm. Värden över 20 Ohm tyder på dåliga skarvar eller delvis skadad kabel som kan ge intermittenta fel."
      },
      {
        title: "Batteri och Laddningssystem",
        content: "Automower 430X drivs av ett 18V Li-ion-batteri. Laddning sker via laddblecken i nosen som dockar mot laddstationens kontaktbleck. Vid problem med laddning, rengör blecken med fint sandpapper och spraya med kontaktspray. Gå in i klipparens servicemeny (håll ner '0' i 3 sekunder i huvudmenyn) och navigera till Info -> Batteri för att avläsa aktuell spänning (V), strömstyrka (mA) och batteritemperatur. Laddströmmen ska normalt ligga på mellan 3000 mA och 4200 mA under snappladdning."
      },
      {
        title: "Hjulmotorer och Drivning",
        content: "Klipparen har borstlösa hjulmotorer med integrerad planetväxel. Om klipparen drar snett, kontrollera hjulmotorernas strömförbrukning och hastighetssensorer i Autocheck. Om en hjulmotor drar mer än 200 mA på plan, torr gräsmatta utan belastning kan växellådan vara skadad eller blockerad av smuts, gräs eller snören som lindat sig runt hjulaxeln."
      }
    ],
    errorCodes: [
      {
        code: "Error 1 - Ingen slingsignal",
        description: "Klipparen detekterar inte slingsignalen från begränsningsslingan.",
        steps: [
          "Kontrollera LED-lampan på laddstationen. Om den lyser grönt, starta om klipparen och försök kalibrera slingsignalen i menyn.",
          "Om den blinkar blått, koppla loss slingkablarna från laddstationen och mät motståndet (resistansen) mellan AL och AR med en multimeter. Det ska vara under 15 Ohm.",
          "Om resistansen är oändlig (avbrott), använd en slingtestare (Wire Tracker) eller en bärbar AM-radio inställd på 500-600 kHz för att följa kabeln och hitta kabelbrottet.",
          "Om lampan lyser rött, testa att ansluta en kort testkabel (ca 10 meter) direkt mellan AL och AR för att utesluta fel på laddstationens kretskort."
        ]
      },
      {
        code: "Error 12 - Fastnat",
        description: "Hjulmotorerna är blockerade eller klipparen har fastnat mot ett hinder.",
        steps: [
          "Stäng av klipparen, lyft upp den och kontrollera att bakhjulen kan rotera helt fritt utan mekaniskt motstånd.",
          "Kontrollera att det inte finns gräs, ståltråd eller skräp som lindats runt hjulaxlarna.",
          "Testa klipparens krocksensorer genom att manuellt trycka chassit framåt, bakåt och åt sidorna. Chassit ska fjädra tillbaka mjukt. Om det kärvar kan krocksensorernas gummidämpare vara spruckna eller smutsiga."
        ]
      },
      {
        code: "Error 4 - Batteriproblem",
        description: "Batteritemperaturen är för hög/låg, eller spänningen faller för snabbt under belastning.",
        steps: [
          "Om felet uppstår vid hög utomhustemperatur, låt klipparen vila i skuggan tills batteritemperaturen faller under 50°C.",
          "Rengör laddningskontakterna på klipparen och laddstationen med fint sandpapper. Smutsiga kontakter skapar övergångsmotstånd och hög värme vid laddning.",
          "Gå in i servicemenyn (håll in 0) -> Info -> Batteri. Kontrollera kapaciteten. Om maximal laddningskapacitet understiger 1500 mAh (ursprungligen 5200 mAh) är batteriet slitet och måste bytas."
        ]
      }
    ]
  },
  {
    id: "caterpillar-320",
    name: "Caterpillar 320 Grävmaskin",
    type: "Hydraulisk Grävmaskin",
    modelCode: "CAT-320-HYD",
    image: "https://images.unsplash.com/photo-1578328819058-b69f3a3b0f6b?auto=format&fit=crop&q=80&w=800",
    description: "Verkstadshandbok för Caterpillar 320 hydraulsystem, pilotkrets, huvudventiler och elektroniska styrsystem (Product Link / Cat ET).",
    safetyInstructions: [
      "HYDRAULTRYCKSVARNING: Systemet arbetar med extremt höga tryck (350 bar / 35 MPa). Stäng alltid av motorn och avlasta ackumulatorns tryck genom att röra spakarna i alla riktningar med tändningen på innan du lossar hydraulslangar.",
      "Säkra alltid bommen mekaniskt med pallning eller sänk ner skopan helt till marken innan du utför mätningar eller underhåll under hydrauliska komponenter.",
      "Använd alltid tjock kartong eller träskiva, aldrig händerna, för att söka efter misstänkta hydrauloljeläckor under tryck. Oljestrålar under högtryck kan lätt penetrera huden och orsaka livshotande skador."
    ],
    recommendedTools: [
      "Cat Electronic Technician (Cat ET) adapter och mjukvara",
      "Hydraulisk manometerlåda (0-600 bar mätområde)",
      "Hydraulolje-provtagningssats (SOS-ventiler)",
      "Flödesmätare för hydraulik",
      "Tätpuck-sats och pluggar för högtrycksslangar"
    ],
    sections: [
      {
        title: "Huvudhydraulik och Arbetstryck",
        content: "Caterpillar 320 använder ett tvåpumpssystem med variabel slagvolym (kolvpumpar) som styrs elektroniskt av maskinstyrenheten (ECM). Huvudarbetstrycket vid full belastning (Relief Pressure) ska ligga på 35 000 kPa ± 500 kPa. Trycket mäts vid testuttagen belägna på huvudventilblocket (Main Control Valve). Justering av huvudöverströmningsventilen görs genom att lossa låsmuttern på ventilens ände och skruva justerskruven medurs för att höja trycket (1 varv motsvarar ca 80 bar)."
      },
      {
        title: "Pilotkrets och Servostyrning",
        content: "Pilotpumpen (en mindre kugghjulspump monterad i serie med huvudkolvpumparna) levererar olja med ett konstant tryck på 4 120 kPa till manöverventilerna (joysticks) och magnetventilerna. Detta tryck är nödvändigt för att förskjuta sliderna i huvudventilen. Om pilotstyrtrycket är för lågt blir maskinen långsam och svag i alla rörelser. Kontrollera pilotfiltret och testa pilotackumulatorn genom att stänga av motorn och kontrollera om bommen kan sänkas med joysticken inom 1 minut."
      },
      {
        title: "Cylinderläckage och Inre Läckage",
        content: "Inre läckage i kolvtätningar leder till cylindervandring (drift), där bommen eller stickan sjunker av sig själv när spakarna står i neutralt läge. Gränsvärdet för bomsänkning är max 10 mm under 10 minuter med varm hydraulolja (55-65°C) och fullt utsträckt aggregat med skopan fylld. Om drift överstiger detta, måste kolvtätningarna bytas eller så läcker huvudventilens chockventiler (Line Relief Valves)."
      }
    ],
    errorCodes: [
      {
        code: "E272",
        description: "Pilot trycksensor fel (Signal utanför tillåtet intervall).",
        steps: [
          "Anslut Cat ET för att läsa av det exakta sensorkalibreringsvärdet i realtid.",
          "Lokalisera pilotsensorn på pilotledningen under hytten eller nära ackumulatorblocket.",
          "Mät spänningen i sensorns kontaktstycke: Det ska finnas en stabil 5.0V referensspänning från ECM samt jord.",
          "Mät signalspänningen (mellan jord och signal): Vid avstängd motor ska spänningen vara ca 0.5V. Vid startad motor med pilotspakarna aktiva ska den ligga på ca 2.5V till 3.5V beroende på tryck. Byt trycksensorn om signalen är permanent 0V eller 5V."
        ]
      },
      {
        code: "E360",
        description: "Hydrauloljetemperatur för hög (Överstiger 90°C).",
        steps: [
          "Kontrollera kylvätskenivån och hydrauloljenivån i maskinen.",
          "Inspektera hydrauloljekylarens kylflänsar efter smuts, löv, lera eller skador som blockerar luftflödet. Rengör med tryckluft inifrån och ut.",
          "Mät fläkthastigheten (om hydrauliskt driven) och kontrollera fläktmotorns bypass-ventil.",
          "Ta ett SOS-oljeprov för att kontrollera viskositet och eventuella spår av metallpartiklar som tyder på inre komponentslitage vilket alstrar extrem friktionsvärme."
        ]
      }
    ]
  },
  {
    id: "tesla-model3",
    name: "Tesla Model 3 Drivlina",
    type: "Elfordon / 3-Fas Synkron Reluktansmotor",
    modelCode: "T-M3-DRIVE",
    image: "https://images.unsplash.com/photo-1617788138017-80ad40651399?auto=format&fit=crop&q=80&w=800",
    description: "Reparations- och felsökningsmanual för Tesla Model 3 bakhjulsdriven/fyrhjulsdriven drivenhet (3-phase PM-SynRM motor, inverter och högspänningsbatteri).",
    safetyInstructions: [
      "LIVSFARA - HÖGSPÄNNING: Högspänningssystemet arbetar med upp till 400 Volt likström (DC). Vidrör aldrig orange färgkodade kablar eller HV-komponenter om inte systemet är fullständigt spänningslöst och isolationsverifierat.",
      "ISOLATIONSPROCEDUR: Stäng av fordonet via skärmen. Dra ur 12V/16V-batteriets minuspol. Koppla loss eller klipp 'First Responder Loop' (placerad under baksätet eller framtill under frunk-kåpan). Mät och verifiera frånvaro av spänning i HV-distributionsboxen (Penthouse) med godkänd tvåpolig spänningsprovare (CAT IV 1000V).",
      "Använd alltid certifierade isolerande skyddshandskar (Klass 0, godkända för 1000V AC / 1500V DC) som nyligen provtryckts efter hål."
    ],
    recommendedTools: [
      "Tesla Toolbox diagnosprogramvara (med CAN-kabelsats)",
      "CAT IV 1000V digital multimeter och isolationsprovare (Megger)",
      "Högspänningsisolerade handskar (Klass 0 1000V) med läderöverdrag",
      "Laddningsstationssimulator (EVSE)",
      "Kylvätskepåfyllare med vakuumsug"
    ],
    sections: [
      {
        title: "Högspänningsbatteri (Penthouse & BMS)",
        content: "Batteripacket på Tesla Model 3 innehåller cellmoduler samt 'Penthouse' - den integrerade elektronikdelen på batteriets ovansida under baksätet. Penthouse rymmer Battery Management System (BMS), HV-kontaktorer, laddare (PCS) och pyro-säkringen. Pyro-säkringen löses ut elektroniskt vid svåra krockar för att omedelbart bryta högspänningskretsen. Vid isolationsfel (isolation fault) utför BMS en mätning av isolationsmotståndet mellan HV-plus/minus och fordonets chassi. Gränsvärdet är minst 500 kOhm. Om värdet är lägre blockeras kontaktorerna från att stängas."
      },
      {
        title: "Drive Inverter och Motorstyrning",
        content: "Drivenheten kombinerar en 3-fas växelströmsmotor, en reduktionsväxel och en kiselkarbid (SiC) inverter i ett kompakt hus. Invetern omvandlar DC från batteriet till variabel 3-fas AC för motorn. Invetern kyls av bilens kylsystemslinga. Vid demontering av drivenheten måste kylvätskan tömmas och invetern därefter vakuumfyllas med Teslas originalkylvätska (G48) för att förhindra luftfickor som snabbt kan överhetta kraftmodulerna under regenerativ bromsning."
      },
      {
        title: "Kylsystem och Termisk Hantering",
        content: "Model 3 använder ett avancerat termiskt system med en fyrvägsventil (Superbottle) som distribuerar kylvätska mellan batteriet, drivenheterna och kupéns värmeväxlare. Det finns två 12V/16V elektriska kylvätskepumpar. Felsökning av kylsystemet görs bäst via Toolbox i läget 'Thermal Performance Test', vilket kör pumparna och ventilerna i specifika sekvenser för att detektera interna flödeshinder eller luftbubblor."
      }
    ],
    errorCodes: [
      {
        code: "BMS_a027",
        description: "Högspänningsisolationsfel detekterat (Isolation Fault).",
        steps: [
          "Koppla in Tesla Toolbox och läs ut det exakta isolationsmotståndet (kOhm). Normalt värde är > 2000 kOhm.",
          "Gör fordonet spänningslöst (dra First Responder Loop, koppla ur lågspänningsbatteriet).",
          "Använd en isolationsprovare (Megger) inställd på 500V DC. Mät isolationsmotståndet för drivenheten (Inverterns DC-ingångar till chassi) och klimatanläggningens kompressor / kupévärmare.",
          "Kontrollera om det finns tecken på kylvätskeläckage i inverterns elanslutningar eller i batteripackets botten, vilket är den vanligaste orsaken till isolationstestfel."
        ]
      },
      {
        code: "DI_a137",
        description: "Drivenhet intern hårdvaruvarning (Drive Inverter Internal Fault).",
        steps: [
          "Kontrollera om felet är permanent eller intermittent. Om maskinen går att köra i 'limp mode', logga CAN-meddelanden via Toolbox.",
          "Verifiera att drivenhetens lågspänningskabelmatta sitter ordentligt och har full kontakt (12V-16V matning och CAN-bus-kommunikation).",
          "Kontrollera drivenhetens oljenivå och byt ut oljefiltret i drivenheten. Inspektera det gamla filtret efter metallspån som kan tyda på mekaniskt ras i reduktionsväxeln.",
          "Om mekaniska fel kan uteslutas och lågspänningsförsörjningen är korrekt, tyder koden på fel i inverterns gate-driver kretskort. Invertermodulen eller hela drivenheten måste då bytas."
        ]
      }
    ]
  }
];
