'use strict';
(() => {
 const states=[
 {
  "id": "08",
  "name": "Baden-Württemberg",
  "brief": ["Gewässerökologie, Grundwasser- und Hochwasserschutz","Wasserwirtschaft des Landes","SchALVO bei zusätzlichen Auflagen. Finanzierung aus dem Entgelt ungeklärt."],
  "levy": true,
  "cooperation": false,
  "route": "Flächenausgleich",
  "use": "Gewässerökologie, Grundwasserschutz und Hochwasserschutz. Für 2026 sind 93 Mio. € Einnahmen aus dem Entgelt veranschlagt.",
  "recipient": "Das Land finanziert wasserwirtschaftliche Aufgaben. Bewirtschafter können gesondert einen Ausgleich nach SchALVO beantragen.",
  "access": "Wirtschaftlicher Nachteil durch zusätzliche Auflagen, etwa in Zone II oder in Nitratproblem- und Sanierungsgebieten. Ausschlüsse prüfen. Antrag über FIONA beim Landratsamt.",
  "note": "Der Landeshaushalt weist für zwei Entgelte zusammen 100,4 Mio. € zweckgebundene Ausgaben aus. Eine direkte Finanzierung des SchALVO-Ausgleichs aus dem Wasserentnahmeentgelt ist hier nicht belegt. Ein freiwilliger Verzicht auf Pflanzenschutzmittel allein löst diesen Ausgleich nicht aus.",
  "links": [
   [
    "Haushalt 2026, Kap. 1005",
    "https://fm.baden-wuerttemberg.de/fileadmin/redaktion/m-fm/intern/Bilder/Haushalt_Finanzen_Steuern/Haushalt_25_26/10_Epl.pdf#page=43"
   ],
   [
    "Umweltministerium",
    "https://um.baden-wuerttemberg.de/de/umwelt-natur/wasser/rechtsvorschriften/wasserentnahmeentgelt"
   ],
   [
    "SchALVO 2026",
    "https://foerderung.landwirtschaft-bw.de/%2CLde/Startseite/Foerderwegweiser/Schutzgebiets_%2Bund%2BAusgleichsverordnung%2B_SchALVO_%2Bfuer%2BWasserschutzgebiete"
   ]
  ]
 },
 {
  "id": "09",
  "name": "Bayern",
  "brief": ["Trinkwasserschutz und Versorgungssicherheit","Kreise und kreisfreie Gemeinden für den Vollzug","Gesondertes Förderprogramm erforderlich"],
  "levy": true,
  "cooperation": false,
  "route": "Landeshaushalt",
  "use": "Schutz von Wasser und Trinkwasser, langfristige Versorgungssicherheit und nachhaltige Bewirtschaftung. Erster Erhebungszeitraum ab 1. Juli 2026, erste Zahlungen 2027.",
  "recipient": "Landkreise und kreisfreie Gemeinden erhalten Pauschalen für den Vollzug. Weitere Ausgaben legt der Haushaltsplan fest.",
  "access": "Art. 81 BayWG nennt keinen unmittelbaren Zuschuss für Betriebe. Für ein Vorhaben muss ein passendes Programm mit eigenen Förderbedingungen vorliegen.",
  "note": "Die Entgeltausnahme für landwirtschaftliche oder gartenbauliche Bewässerung durch Wasser- und Bodenverbände ist keine pauschale Befreiung aller Betriebe. Aus den geprüften Quellen ergibt sich noch kein Förderbetrag für ein Anbauprojekt.",
  "links": [
   [
    "Art. 81 BayWG",
    "https://www.gesetze-bayern.de/Content/Document/BayWG-81"
   ],
   [
    "Art. 78 BayWG",
    "https://www.gesetze-bayern.de/Content/Document/BayWG-78"
   ],
   [
    "Erster Zahlungszeitraum",
    "https://aelf-al.bayern.de/gartenbau/400401/index.php"
   ]
  ]
 },
 {
  "id": "11",
  "name": "Berlin",
  "brief": ["Grundwasserschutz und Sanierung","Land Berlin","Kein direkter Flächenantrag vorgesehen"],
  "levy": true,
  "cooperation": false,
  "route": "Vorrang im Haushalt",
  "use": "Vorrang haben Menge und Qualität des Grundwassers, Gefahrenabwehr und Schadensbeseitigung. Einnahmeansatz 2026 und 2027 jeweils 60 Mio. €.",
  "recipient": "Das Land finanziert Schutz- und Sanierungsaufgaben. Die Berliner Wasserbetriebe sind im Haushalt als Zahler ausgewiesen.",
  "access": "Ein direkter Antrag für landwirtschaftliche Flächenmaßnahmen ist in § 13a BWG nicht vorgesehen. Bei einem konkreten Grundwasserrisiko die zuständige Senatsverwaltung einbeziehen.",
  "note": "Die Einnahmeerwartung ist keine Ausgabenzusage. Das Gesetz gibt dem Grundwasserschutz Vorrang, ohne das gesamte Aufkommen für eine bestimmte Empfängergruppe zu reservieren.",
  "links": [
   [
    "§ 13a BWG",
    "https://gesetze.berlin.de/bsbe/?query=DOKNR%3Ajlr-NNLBE0000485ANN00000000032&source=PermaLink"
   ],
   [
    "Haushalt, Titel 11147",
    "https://www.berlin.de/sen/finanzen/haushalt/downloads/haushaltsplan-2026-27/band07_2026_2027_epl-07.pdf?ts=1771256328#page=99"
   ]
  ]
 },
 {
  "id": "12",
  "name": "Brandenburg",
  "brief": ["Renaturierung, Hochwasserschutz und Wasserrückhalt","Land und Projektträger je Programm","Richtlinie zum Landschaftswasserhaushalt prüfen"],
  "levy": true,
  "cooperation": false,
  "route": "Projektmittel",
  "use": "Nach Verwaltungskosten etwa Gewässersanierung, Renaturierung, Hochwasserschutz sowie Investitionen in Wasserqualität und Wassersparen.",
  "recipient": "Das Land finanziert unter anderem Betrieb und Unterhaltung von Hochwasserschutzanlagen. Wer Projektmittel beantragen kann, regelt das jeweilige Programm.",
  "access": "§ 40 BbgWG regelt die Verwendung. Für Rückhalt und Wassermanagement kann die Richtlinie Landschaftswasserhaushalt infrage kommen. Antragsfenster und Trägerschaft vorab klären.",
  "note": "Das EFRE/JTF-Programm nennt Wassernutzungsentgelte als eine Finanzierungsquelle des Landes für Hochwasserschutzanlagen. Die separate ELER-Richtlinie ist ein weiterer Prüfweg. Eine Finanzierung dieser Richtlinie aus dem Entgelt ist hier nicht nachgewiesen.",
  "links": [
   [
    "Landesministerium",
    "https://mleuv.brandenburg.de/mleuv/de/aktuelles/presseinformationen/detail/~01-09-2026-anpassung-des-wassernutzungsentgelts"
   ],
   [
    "EFRE/JTF, S. 142",
    "https://efre.brandenburg.de/sixcms/media.php/9/2026_10_29_EFRE_JTF_Programm_Lesefassung.pdf#page=142"
   ],
   [
    "Richtlinie Wasserhaushalt",
    "https://mleuv.brandenburg.de/mleuv/de/service/foerderung/wasser/eler-richtlinie-lwh/"
   ]
  ]
 },
 {
  "id": "04",
  "name": "Bremen",
  "brief": ["Beratung und Wasserschutz auf der Fläche","wesernetz und teilnehmende Betriebe","Vertrag im Gewinnungs- oder Schutzgebiet"],
  "levy": true,
  "cooperation": true,
  "route": "Vertrag",
  "use": "Umweltressourcen und öffentliche Trinkwasserversorgung. Im Versorgungskonzept sind rund 60.000 € pro Jahr für Beratung und Flächenmaßnahmen dokumentiert.",
  "recipient": "Das Land stellt wesernetz über einen Finanzhilfevertrag Mittel bereit. Wasserversorger vereinbaren die Maßnahmen mit landwirtschaftlichen Betrieben.",
  "access": "Flächen in Gewinnungs- oder Schutzgebieten. Die Kooperationen priorisieren hohe Nitratwerte oder ungünstige Standorte. Beispiele sind Zwischenfrüchte und die Umwandlung von Acker in Grünland.",
  "note": "Das Bremer Trinkwasserversorgungskonzept nennt drei Kooperationen und kostenlose Beratung. Vor einer Projektplanung bei wesernetz nach dem aktuellen Vertragsgebiet, der Maßnahmenliste und freien Mitteln fragen.",
  "links": [
   [
    "§ 8 BremWEGG",
    "https://www.transparenz.bremen.de/metainformationen/gesetz-ueber-die-erhebung-einer-wasserentnahmegebuehr-bremwegg-in-der-fassung-der-bekanntmachung-vom-23-april-2004-187100?template=20_gp_ifg_meta_detail_d"
   ],
   [
    "Versorgungskonzept, Abschnitt 4.3",
    "https://www.rathaus.bremen.de/sixcms/media.php/13/20250114_top%204_Zukunftssichere_Wasserversorgung_N.pdf#page=61"
   ]
  ]
 },
 {
  "id": "02",
  "name": "Hamburg",
  "brief": ["Allgemeiner Landeshaushalt","Kein fester Empfängerkreis","Eigener Antragsweg nicht belegt"],
  "levy": true,
  "cooperation": false,
  "route": "Allgemeiner Haushalt",
  "use": "Die Stadt erhebt ein Entgelt. Der Ländervergleich weist für Hamburg keine gesetzliche Zweckbindung aus.",
  "recipient": "Die Einnahmen fließen in den allgemeinen Haushalt. Aus der Zahlung lässt sich kein bestimmter Empfänger ableiten.",
  "access": "Ein eigener Antragsweg für Landwirte aus dem Entgelt ist nicht belegt. Für konkrete Vorhaben kommen gesonderte Haushaltstitel oder Vereinbarungen mit Versorgern infrage.",
  "note": "Die Hamburger Umweltbehörde erläutert die Erhebung. Die Einordnung der Mittelverwendung beruht auf dem BUND-Vergleich von 2025. Bei länderübergreifenden Versorgern ist der Ort der Wassergewinnung entscheidend. Die Hamburger Wasserwerke sind beispielsweise auch Vertragspartner in Niedersachsen.",
  "links": [
   [
    "Hamburger Umweltbehörde",
    "https://www.hamburg.de/service/info/111148784/"
   ],
   [
    "BUND-Vergleich, S. 6",
    "https://www.bund.net/fileadmin/user_upload_bund/publikationen/fluesse/Wasserentnahmeentgelte-Laender-Bericht-BUND-2025.pdf#page=6"
   ],
   [
    "Vertragspartner Niedersachsen",
    "https://www.umwelt.niedersachsen.de/startseite/aktuelles/pressemitteilungen/mehr-als-22-millionen-euro-fur-den-trinkwasserschutz-250263.html"
   ]
  ]
 },
 {
  "id": "06",
  "name": "Hessen",
  "brief": ["Kein Landesentgelt","–","Andere Programme oder Wasserkooperationen prüfen"],
  "levy": false,
  "cooperation": false,
  "route": "Kein Entgelt",
  "use": "Kein allgemeines Wasserentnahmeentgelt des Landes. Aus dieser Quelle stehen daher keine Einnahmen zur Verfügung.",
  "recipient": "Keine Empfänger aus einem Landesentgelt.",
  "access": "Andere Landesprogramme und direkte Vereinbarungen mit Wasserversorgern sind separat zu prüfen.",
  "note": "Die Aussage betrifft die Entnahmeabgabe. Sie sagt nichts über örtliche Trinkwasserpreise oder die Finanzierung anderer Gewässerschutzprojekte aus.",
  "links": [
   [
    "Ländervergleich nach Einführung in Bayern",
    "https://bayrvr.boorberg.de/2026/07/27/gesetz-zur-aenderung-des-bayerischen-wassergesetzes/"
   ],
   [
    "VKU 2026",
    "https://www.vku.de/themen/preise-und-gebuehren/artikel/neue-vku-grafik-wasserentnahmeentgelte-der-bundeslaender-2026-im-vergleich/"
   ]
  ]
 },
 {
  "id": "13",
  "name": "Mecklenburg-Vorpommern",
  "brief": ["Gewässerunterhaltung, Hochwasser- und Küstenschutz","Land, Unterhaltungsträger und Kommunen","Zahlung für freiwilligen PSM-Verzicht nicht belegt"],
  "levy": true,
  "cooperation": false,
  "route": "Zweckgebundene Ausgaben",
  "use": "Gewässergüte, Gewässerunterhaltung sowie Hochwasser- und Küstenschutz. 2025 wurden rund 12,96 Mio. € verwendet. 2026 sind 10 Mio. € veranschlagt.",
  "recipient": "Land und Unterhaltungsträger, etwa für Gewässer erster Ordnung. Gemeinden und Gemeindeverbände erhalten Kosten für die Festsetzung erstattet.",
  "access": "Maßgeblich sind § 36 Abs. 3 LWaKüG und die Haushaltstitel. Eine Auszahlung an Betriebe für freiwilligen Pflanzenschutzverzicht ist darin nicht belegt.",
  "note": "Die neuen Beregnungssätze gelten laut Amt Crivitz für Entnahmen ab 1. Januar 2027. Die Erklärung für 2027 ist bis 31. Januar 2028 einzureichen. Frostschutzberegnung im Obstbau bleibt ausgenommen. Die Landtagsauskunft trennt abgeschlossene Jahre von vorläufigen Buchungen 2026.",
  "links": [
   [
    "Landtag 9/67, Anlage 2",
    "https://www.dokumentation.landtag-mv.de/parldok/dokument/72389#page=8"
   ],
   [
    "Amt Crivitz",
    "https://www.amt-crivitz.de/das-amt/aktuelles/bekanntmachungen/Info-Neuerungen-LWaKueG-M-V/"
   ],
   [
    "§§ 34–36 und 88 LWaKüG",
    "https://www.umwelt-online.de/regelwerk/wasser/laender/mv/lwg26.htm"
   ]
  ]
 },
 {
  "id": "03",
  "name": "Niedersachsen",
  "brief": ["Freiwilliger Trinkwasserschutz","Versorger und Betriebe über Kooperationen","Zusatzleistung im Gewinnungsgebiet, etwa Herbizidverzicht"],
  "levy": true,
  "cooperation": true,
  "route": "Freiwillige Vereinbarung",
  "use": "Die Entnahmegebühr finanziert freiwillige Flächenmaßnahmen im Trinkwasserschutz. 2026 wurden 17 neue Verträge über insgesamt 22,7 Mio. € für fünf Jahre geschlossen.",
  "recipient": "Das Land schließt Verträge mit Versorgern. Örtliche Kooperationen vereinbaren mit Bewirtschaftern einen Ausgleich für Mehraufwand oder Ertragseinbußen.",
  "access": "Fläche im Trinkwassergewinnungsgebiet, örtliches Schutzkonzept und zusätzliche Leistung. Maßnahme I.L umfasst unter anderem Herbizidverzicht mit ausschließlich mechanischer Beikrautregulierung und Schlagkartei.",
  "note": "Der Maßnahmenkatalog nennt für I.L b und c bis zu 1.075 €/ha im Jahr als Obergrenze. Die Kooperation berechnet den örtlichen Betrag. Wurden die Geräte für mechanische Beikrautregulierung bereits anderweitig bezuschusst, schließt der Katalog I.L aus. Die 22,7 Mio. € umfassen auch Beratung und sind keine freie Ausschreibung. Zu den Vertragspartnern zählen der Wasserverband Hümmling und die Hamburger Wasserwerke.",
  "links": [
   [
    "Finanzierung",
    "https://www.nlwkn.niedersachsen.de/startseite/wasserwirtschaft/grundwasser/niedersachsisches_kooperationsmodell_trinkwasserschutz/niedersachsisches-kooperationsmodell-trinkwasserschutz-120440.html"
   ],
   [
    "Antrag und Vertrag",
    "https://www.nlwkn.niedersachsen.de/startseite/wasserwirtschaft/grundwasser/niedersachsisches_kooperationsmodell_trinkwasserschutz/finanzhilfe/zuschuss-fur-den-trinkwasserschutz-111360.html"
   ],
   [
    "Verträge 2026",
    "https://www.umwelt.niedersachsen.de/startseite/aktuelles/pressemitteilungen/mehr-als-22-millionen-euro-fur-den-trinkwasserschutz-250263.html"
   ],
   [
    "Maßnahme I.L",
    "https://www.nlwkn.niedersachsen.de/download/73463/Massnahmenkatalog_fuer_Freiwillige_Vereinbarungen_in_fuer_den_Gewaesserschutz_sensiblen_Bereichen_des_Nds._Ministerium_fuer_Umwelt_Energie_und_Klimaschutz_Stand_01.07.2024_.pdf#page=14"
   ],
   [
    "Hinweise 2026",
    "https://www.nlwkn.niedersachsen.de/download/209297/Hinweise_Abwicklung_FV_Stand_02.04.2026_.pdf#page=1"
   ]
  ]
 },
 {
  "id": "05",
  "name": "Nordrhein-Westfalen",
  "brief": ["Rohwasserschutz und Gewässerbewirtschaftung","Versorger verrechnen anerkannte Kosten","Kooperationsvertrag mit Betrieben oder Landwirtschaftskammer"],
  "levy": true,
  "cooperation": true,
  "route": "Verrechnung",
  "use": "Der Haushalt 2026 rechnet mit 20,39 Mio. € verrechneten Kooperationskosten. Vom verbleibenden Aufkommen sind 64,6 Mio. € für die Wasserrahmenrichtlinie vorgesehen.",
  "recipient": "Entgeltpflichtige öffentliche Wasserversorger finanzieren Beratung, Gewässerschutzmaßnahmen oder Erfolgskontrollen. Sie verrechnen anerkannte Kosten mit ihrem Entgelt.",
  "access": "Vertrag mit der Landwirtschaft oder Landwirtschaftskammer zum Schutz des entnommenen Rohwassers. Ausgaben des Veranlagungsjahres beim LANUK mit dem Vordruck „Kooperation“ nachweisen.",
  "note": "Für die Ansprache ist die örtliche Wasserkooperation der erste Kontakt. Vorab klären, welche zusätzlichen Maßnahmen und Erfolgskontrollen sie anerkennt. Der Haushaltsansatz ist keine Direktzahlung je Hektar. Der Plan nennt außerdem Altlastensanierung, Verwaltung und allgemeine Haushaltsmittel.",
  "links": [
   [
    "§ 8 WasEG",
    "https://igsvtu.lanuk.nrw.de/vtu/doc.app?DATEI=7%2Fdokus%2F70203.pdf#page=3"
   ],
   [
    "LANUK-Merkblatt",
    "https://www.lanuk.nrw.de/fileadmin/lanuv/wasser/umweltabgaben/pdf/WasEG_Merkblatt.pdf#page=3"
   ],
   [
    "Haushalt 2026, Titel 099 11",
    "https://www.haushalt.fm.nrw.de/daten/hh2026.ges/daten/pdf/2026/hh10/kap050.pdf#page=2"
   ]
  ]
 },
 {
  "id": "07",
  "name": "Rheinland-Pfalz",
  "brief": ["Gewässerschutz, 50 % der anerkannten Kosten verrechenbar","Versorger oder Getränkehersteller","Vertrag und Kontrolle der Maßnahmen"],
  "levy": true,
  "cooperation": true,
  "route": "Verrechnung",
  "use": "Nachhaltige Gewässerbewirtschaftung. 50 % der anerkennungsfähigen Kooperationsaufwendungen lassen sich mit dem Entgelt desselben Jahres verrechnen.",
  "recipient": "Wasserversorger oder Getränkehersteller schließen Verträge mit landwirtschaftlichen Betrieben und machen die Aufwendungen bei der oberen Wasserbehörde geltend.",
  "access": "Verbindlicher Vertrag mit nachweislich gewässerschonenden Maßnahmen. Umsetzung und Wirksamkeit kontrollieren. Für rote Grundwasserkörper nennt die SGD Nord eine mögliche Zusatzförderung von 30 %.",
  "note": "Vor Vertragsabschluss mit der zuständigen Struktur- und Genehmigungsdirektion die Gebietskulisse, Bemessungsgrundlage und Kombinierbarkeit nach der Förderrichtlinie einschließlich der Beihilfegrenzen klären. Die Verrechnung betrifft die Ausgaben des Entgeltpflichtigen. Ein pauschaler Fördersatz für den Betrieb lässt sich daraus nicht ableiten.",
  "links": [
   [
    "SGD Nord und Mustervertrag",
    "https://sgdnord.rlp.de/themen/wasserwirtschaft/abwasserabgabe/-wasserentnahmeentgelt/wasserentnahmeentgelt"
   ],
   [
    "Förderrichtlinie, Nr. 2.4",
    "https://mkuem.rlp.de/fileadmin/14/Service/Publikationen/Broschuere_FoerderrichtlinieWasserwirtschaft_2022.pdf#page=28"
   ]
  ]
 },
 {
  "id": "10",
  "name": "Saarland",
  "brief": ["Grundwasserschutz und EU-Wasservorgaben","Agrarprogramme im Haushalt 2021/22","Mittel für 2026 nicht bestätigt"],
  "levy": true,
  "cooperation": false,
  "route": "Ökologische Maßnahmen",
  "use": "Nach den Vollzugskosten soll das Land die Mittel vor allem für den Grundwasserschutz und die Umsetzung europäischer Wasservorgaben verwenden.",
  "recipient": "Der Landeshaushalt 2021/22 nannte unter anderem Agrarumweltmaßnahmen und ökologischen Anbau. Das ist ein historisches Finanzierungsbeispiel.",
  "access": "Für Betriebe gelten die Bedingungen des jeweiligen Agrarprogramms. Eine entsprechende Zuweisung aus dem Entgelt für 2026 konnte nicht bestätigt werden.",
  "note": "Ein Bewirtschaftungsvertrag sollte erst nach Prüfung des aktuellen Förderaufrufs und der Haushaltsdeckung kalkuliert werden. Der frühere Haushaltsplan belegt die damalige Zuordnung, keinen heutigen Anspruch.",
  "links": [
   [
    "§ 8 Landesgesetz",
    "https://www.umwelt-online.de/regelwerk/cgi-bin/suchausgabe.cgi?pfad=%2Fwasser%2Flaender%2Fsaar%2Fgrw.htm&such=Umwelt"
   ],
   [
    "Haushalt 2021/22, Titel 099 02",
    "https://www.saarland.de/SharedDocs/Downloads/DE/mfe/Haushaltsplan_2021-2022/Einzelplan09.pdf?__blob=publicationFile&v=1#page=37"
   ]
  ]
 },
 {
  "id": "14",
  "name": "Sachsen",
  "brief": ["Gewässerqualität, Hochwasserschutz und Wassersparen","Unter anderem Landestalsperrenverwaltung","Eigenes förderfähiges Projekt erforderlich"],
  "levy": true,
  "cooperation": false,
  "route": "Zweckgebundene Ausgaben",
  "use": "Gewässerqualität und -ökologie, ökologischer Hochwasserschutz und Wassersparen. Der Verwendungsbericht nennt für 2024 rund 6,98 Mio. € Ausgaben.",
  "recipient": "Die Landestalsperrenverwaltung erhielt für die Verbesserung des Gewässerzustands 2024 rund 2,13 Mio. €.",
  "access": "Die Verwendung richtet sich nach § 91g SächsWG und dem konkreten Haushaltstitel. Für einen Anbauversuch wäre ein eigenes förderfähiges Vorhaben zu benennen.",
  "note": "Der Bericht unterscheidet tatsächliche Auszahlungen von Bewilligungen und Bindungen für Folgejahre. Die genannten Summen sind Auszahlungen, keine aktuell verfügbaren Fördermittel.",
  "links": [
   [
    "§ 91g SächsWG",
    "https://revosax.sachsen.de/vorschrift/12868-SaechsWG"
   ],
   [
    "Verwendungsbericht 2024",
    "https://www.wasser.sachsen.de/download/Gesamtverwendungsbericht_WEA_2024.pdf#page=2"
   ]
  ]
 },
 {
  "id": "15",
  "name": "Sachsen-Anhalt",
  "brief": ["Zuschüsse für kooperativen Gewässerschutz","Öffentliche Wasserversorger","Freiwilliger Vertrag im förderfähigen Gebiet. Mittel offen."],
  "levy": true,
  "cooperation": true,
  "route": "Zuschuss laut Gesetz",
  "use": "Das Land verwendet das verbleibende Entgelt für wasserwirtschaftliche Aufgaben. § 105 WG LSA nennt ausdrücklich Zuschüsse zum kooperativen Gewässerschutz.",
  "recipient": "Öffentliche Wasserversorger können im Rahmen verfügbarer Haushaltsmittel Zuschüsse zu ihren Leistungen an Bewirtschafter erhalten.",
  "access": "Freiwillige Vereinbarung in einem festgesetzten oder nach § 51 WHG festsetzungsfähigen Schutzgebiet. Erforderlich sind richtlinienkonforme Maßnahmen und ein Vertrag zwischen Land und Versorger.",
  "note": "§ 76 WG LSA umfasst auch Ausgleich für Nutzungseinschränkungen. Vor Projektbeginn bei der Wasserwirtschaftsverwaltung klären, welche Richtlinie und Haushaltsmittel aktuell verfügbar sind. Ein offener Förderaufruf wurde nicht bestätigt.",
  "links": [
   [
    "§ 105 WG LSA",
    "https://lvwa.sachsen-anhalt.de/fileadmin/Bibliothek/Politik_und_Verwaltung/LVWA/LVwA/Dokumente/3_wirtschaft_kultur_verbrschutz_bau/309/4_landwirtschaftumwelt/404/Wasserentnahmeentgelt/WG_LSA_2014.pdf#page=42"
   ],
   [
    "§ 76 WG LSA",
    "https://lvwa.sachsen-anhalt.de/fileadmin/Bibliothek/Politik_und_Verwaltung/LVWA/LVwA/Dokumente/4_landwirtschaftumwelt/404/Wasserentnahmeentgelt/WG_LSA_2014.pdf#page=28"
   ],
   [
    "Landesverwaltungsamt",
    "https://lvwa.sachsen-anhalt.de/das-lvwa/landwirtschaft-umwelt/wasser/wasserentnahmeentgelt"
   ]
  ]
 },
 {
  "id": "01",
  "name": "Schleswig-Holstein",
  "brief": ["Gewässerschutz und Vertragsnaturschutz","Betriebe über die Landgesellschaft","Bei „Ackerlebensräume“ Brache oder Begrünung ohne Düngung und PSM"],
  "levy": true,
  "cooperation": false,
  "route": "Vertragsnaturschutz",
  "use": "Nach Abzug der Verwaltungskosten sind 70 % für nachhaltige Gewässerbewirtschaftung gebunden. Der Haushaltsentwurf 2026 nennt 4,44 Mio. € für Vertragsnaturschutz und 595.000 € für flächenhaften Grundwasserschutz.",
  "recipient": "Das Land verteilt die Mittel über Haushaltstitel. Betriebe können über die Landgesellschaft Verträge für bestimmte Naturschutzmaßnahmen schließen.",
  "access": "Das Vertragsmuster „Ackerlebensräume“ verlangt mineralisches Ackerland und auf den Vertragsflächen den Verzicht auf Düngung und Pflanzenschutz. Es betrifft Brachen und Begrünung.",
  "note": "Die Planung belegt einen Beitrag der Wasserabgabe zum Vertragsnaturschutz insgesamt. Die Finanzierung einzelner Verträge ist daraus nicht ablesbar. Aus den Auflagen für Brachen folgt keine Förderung produktiver Getreideflächen.",
  "links": [
   [
    "Haushaltsentwurf 2026, S. 193",
    "https://www.schleswig-holstein.de/DE/fachinhalte/H/haushalt_landeshaushalt/Downloads/HHE2026/ep13.pdf?__blob=publicationFile&v=3#page=193"
   ],
   [
    "Ackerlebensräume 2026",
    "https://www.schleswig-holstein.de/DE/fachinhalte/V/vertragsnaturschutz/Downloads/Ackerlebensraeume.pdf?__blob=publicationFile&v=7#page=1"
   ]
  ]
 },
 {
  "id": "16",
  "name": "Thüringen",
  "brief": ["Kein Landesentgelt","–","Andere Programme oder Wasserkooperationen prüfen"],
  "levy": false,
  "cooperation": false,
  "route": "Kein Entgelt",
  "use": "Kein allgemeines Wasserentnahmeentgelt des Landes. Aus dieser Quelle stehen daher keine Einnahmen zur Verfügung.",
  "recipient": "Keine Empfänger aus einem Landesentgelt.",
  "access": "Andere Landesprogramme und direkte Vereinbarungen mit Wasserversorgern sind separat zu prüfen.",
  "note": "Fehlende Einnahmen aus einem Wasserentnahmeentgelt schließen eine Zusammenarbeit mit der Wasserwirtschaft aus anderen Mitteln nicht aus.",
  "links": [
   [
    "Ländervergleich nach Einführung in Bayern",
    "https://bayrvr.boorberg.de/2026/07/27/gesetz-zur-aenderung-des-bayerischen-wassergesetzes/"
   ],
   [
    "VKU 2026",
    "https://www.vku.de/themen/preise-und-gebuehren/artikel/neue-vku-grafik-wasserentnahmeentgelte-der-bundeslaender-2026-im-vergleich/"
   ]
  ]
 }
];
 const filter=$('feesFilter'),stateSelect=$('feesState'),body=$('feesRows');
 const details=tableDetails(body,$('feesEntry'));
 const headers=Array.from($('wasserentnahme').querySelectorAll('thead th'),th=>th.textContent);
 const notes={
  all:'14 von 16 Ländern erheben ein Entgelt. Eine Zweckbindung für den Wasserschutz allein gibt Betrieben noch keinen Anspruch auf Förderung.',
  cooperation:'Diese fünf Länder haben einen dokumentierten Weg über Verträge, Zuschüsse oder Verrechnung zwischen Wasserwirtschaft und Landwirtschaft. Die Bedingungen und der aktuelle Mittelzugang unterscheiden sich.',
  levy:'Bei einer Verrechnung bezahlt der Versorger die vereinbarte Maßnahme und zieht anerkannte Kosten von seiner Entgeltschuld ab. Bei einem Zuschuss zahlt das Land nach eigenen Förderregeln.',
  none:'Ohne Wasserentnahmeentgelt entfällt diese Finanzierungsquelle. Andere Förderprogramme bleiben möglich.'
 };
 function group(){
  return states.filter(r=>({all:true,cooperation:r.cooperation,levy:r.levy,none:!r.levy})[filter.value]);
 }
 function selection(){
  return group().filter(r=>!stateSelect.value||stateSelect.value===r.id);
 }
 function render(){
  const rows=selection();
  $('feesCount').textContent=rows.length+(rows.length===1?' Land':' Länder');
  $('feesNote').textContent=notes[filter.value];
  details.reset(rows.map(r=>({name:r.name,links:r.links,fields:[
   ['Mittelverwendung',r.use],['Empfänger',r.recipient],['Zugang',r.access],['Einordnung',r.note]
  ]})));
  body.innerHTML=rows.map((r,i)=>{
   const cells=r.brief.map((s,j)=>'<td data-label="'+esc(headers[j+1])+'">'+esc(s)+'</td>').join('');
   return '<tr class="fees-main"><th scope="row">'+esc(r.name)+
    '<span class="fees-route'+(r.cooperation?' fees-coop':'')+'">'+esc(r.route)+'</span></th>'+cells+
    '<td>'+details.trigger(r.name,i)+'</td></tr>';
  }).join('');
  document.querySelector('#wasserentnahme .fees-table').scrollTop=0;
 }
 function populate(){
  stateSelect.replaceChildren(new Option('Alle Länder der Auswahl',''));
  for(const r of group())stateSelect.add(new Option(r.name,r.id));
  render();
 }
 filter.onchange=populate;
 stateSelect.onchange=render;
 $('feesCSV').onclick=()=>{
  const count=Math.max(...states.map(r=>r.links.length));
  const table=[['Bundesland','Entgelt','Zugang','Kooperation Wasserwirtschaft und Landwirtschaft belegt','Mittelverwendung','Wer erhält die Mittel?','Voraussetzungen und Zugang','Einordnung','Recherchestand',...Array.from({length:count},(_,i)=>['Quelle '+(i+1),'Link '+(i+1)]).flat()]];
  for(const r of selection()){
   const row=[r.name,r.levy?'Ja':'Nein',r.route,r.cooperation?'Ja':'Nicht belegt',r.use,r.recipient,r.access,r.note,'14.12.2026',...r.links.flat()];
   while(row.length<table[0].length)row.push('');
   table.push(row);
  }
  const csv=table.map(row=>row.map(s=>'"'+s.replaceAll('"','""')+'"').join(';')).join('\r\n');
  download(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}),'Wasserentnahmeentgelte_'+(stateSelect.value||filter.value)+'_2026-12-14.csv');
 };
 populate();
})();
