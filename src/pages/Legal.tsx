import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { openCookiePreferences } from '../utils/cookieConsent';

const Legal = () => {
  return (
    <div className="min-h-screen bg-[#FAFAFA] dark:bg-gray-900 transition-colors duration-300">
      <SEO
        title="Mentions légales, Confidentialité APDP Bénin & Conditions — MIDEESSI TECH S.A.R.L."
        description="Mentions légales officielles de MIDEESSI TECH S.A.R.L. (Cotonou, Bénin), politique de confidentialité conforme au Livre V de la Loi n° 2017-20 (APDP Bénin) et traitement des dossiers MIDEESSI ACCÈS."
      />

      {/* Header */}
      <div className="bg-gradient-to-br from-[#191970] to-[#0e1a4d] text-white py-12 sm:py-16 pt-24 sm:pt-28">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="inline-flex items-center text-[#ffd700] hover:text-[#ffed4e] font-semibold mb-6 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Retour à l’accueil
          </Link>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4">
            Mentions légales et Politique de confidentialité
          </h1>
          <p className="text-gray-200 text-base sm:text-lg">
            Informations légales de MIDEESSI TECH S.A.R.L., conformité APDP Bénin (Loi n° 2017-20) et conditions d’utilisation
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        {/* Mentions Légales */}
        <section className="mb-16" id="mentions-legales">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-1 h-8 bg-[#ffd700]" />
            <h2 className="text-2xl sm:text-3xl font-bold text-[#191970] dark:text-white">
              Mentions légales
            </h2>
          </div>

          <div className="space-y-6 text-[#111111] dark:text-gray-300">
            <div>
              <h3 className="font-bold text-lg text-[#191970] dark:text-white mb-2">
                Éditeur du site
              </h3>
              <div className="bg-white dark:bg-gray-800 p-5 rounded-xl border border-gray-200 dark:border-gray-700 border-l-4 border-l-[#ffd700] space-y-1.5 text-sm sm:text-base">
                <p className="font-bold text-[#111111] dark:text-white">MIDEESSI TECH S.A.R.L.</p>
                <p>Société à Responsabilité Limitée de droit OHADA</p>
                <p>
                  <span className="font-semibold">Capital social :</span> 3 000 000 FCFA
                </p>
                <p>
                  <span className="font-semibold">Immatriculation RCCM :</span> RB/COT/26 B 43411 (Tribunal de Commerce de Cotonou)
                </p>
                <p>
                  <span className="font-semibold">Identifiant Fiscal Unique (IFU) :</span> 3202688549855
                </p>
                <p>
                  <span className="font-semibold">Siège social :</span> Îlot 1953, Parcelle O, Zogbo, 9e arrondissement, Cotonou, République du Bénin
                </p>
                <p>
                  <span className="font-semibold">Gérant &amp; Responsable de publication :</span> Vivotin Medessi COOVI
                </p>
              </div>
            </div>

            <div>
              <h3 className="font-bold text-lg text-[#191970] dark:text-white mb-2">
                Contact officiel &amp; Conformité APDP
              </h3>
              <div className="bg-white dark:bg-gray-800 p-5 rounded-xl border border-gray-200 dark:border-gray-700 border-l-4 border-l-[#ffd700] space-y-1.5 text-sm sm:text-base">
                <p>
                  <span className="font-semibold">Email :</span>{' '}
                  <a href="mailto:contact@mideessi.com" className="text-[#191970] dark:text-[#ffd700] underline">
                    contact@mideessi.com
                  </a>
                </p>
                <p>
                  <span className="font-semibold">WhatsApp &amp; Ligne commerciale MIDEESSI ACCÈS :</span> +229 90 11 84 43
                </p>
                <p>
                  <span className="font-semibold">Standard téléphonique :</span> +229 01 64 40 96 91
                </p>
              </div>
            </div>

            <div>
              <h3 className="font-bold text-lg text-[#191970] dark:text-white mb-2">
                Hébergement &amp; Infrastructure
              </h3>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                L’interface web <code className="text-sm">mideessi.com</code> est hébergée chez Netlify Inc., 2325 3rd St, Suite 215, San Francisco, CA 94107, États-Unis. Les bases de données, l’authentification et le coffre documentaire privé chiffré sont opérés sur infrastructure Supabase Inc. encadrée par des garanties contractuelles de sécurité (Data Processing Agreement).
              </p>
            </div>

            <div>
              <h3 className="font-bold text-lg text-[#191970] dark:text-white mb-2">
                Propriété intellectuelle
              </h3>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                Tous les contenus publiés sur ce site (textes, images, vidéos, graphiques, maquettes, code source, logos) sont la propriété exclusive de MIDEESSI TECH S.A.R.L. ou de ses partenaires et sont protégés par l’Accord de Bangui (OAPI — Annexe VII), la Loi n° 2005-30 relative au droit d’auteur en République du Bénin et la Loi n° 2017-20 portant Code du Numérique. Toute reproduction, distribution ou utilisation sans autorisation écrite préalable est interdite.
              </p>
            </div>

            <div>
              <h3 className="font-bold text-lg text-[#191970] dark:text-white mb-2">
                Limitation de responsabilité
              </h3>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                MIDEESSI TECH S.A.R.L. s’efforce de fournir des informations exactes et à jour sur ce site. Toutefois, nous ne garantissons pas l’exhaustivité ou l’absence totale d’erreurs temporaires des contenus publiés. Les tarifs définitifs et délais d’exécution des prestations web font systématiquement l’objet d’une confirmation écrite préalable avant tout engagement financier.
              </p>
            </div>
          </div>
        </section>

        {/* Politique de Confidentialité — APDP Bénin */}
        <section className="mb-16" id="confidentialite">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-1 h-8 bg-[#ffd700]" />
            <h2 className="text-2xl sm:text-3xl font-bold text-[#191970] dark:text-white">
              Politique de confidentialité (Conformité APDP Bénin)
            </h2>
          </div>

          <div className="space-y-6 text-gray-700 dark:text-gray-300 leading-relaxed">
            <p>
              <strong>MIDEESSI TECH S.A.R.L.</strong>, en qualité de responsable de traitement représenté par son Gérant Vivotin Medessi COOVI, s’engage à protéger vos données personnelles conformément au <strong>Livre V de la Loi n° 2017-20 du 20 avril 2018 portant Code du Numérique en République du Bénin</strong> (modifiée par la Loi n° 2020-35 du 6 janvier 2021), sous le contrôle de l’<strong>Autorité de Protection des Données à caractère Personnel (APDP Bénin — <a href="https://apdp.bj" target="_blank" rel="noopener noreferrer" className="text-[#191970] dark:text-[#ffd700] underline">apdp.bj</a>)</strong>.
            </p>

            <div>
              <h3 className="font-bold text-lg text-[#191970] dark:text-white mb-2">
                Traitement spécifique MIDEESSI Web &amp; MIDEESSI ACCÈS (Minimisation stricte)
              </h3>
              <div className="bg-white dark:bg-gray-800 p-5 rounded-xl border border-gray-200 dark:border-gray-700 space-y-3 text-sm sm:text-base">
                <p>
                  <span className="font-semibold text-[#111111] dark:text-white">• Paiement comptant (50 % / 50 % ou intégral) :</span>{' '}
                  <strong>Zéro (0) pièce d’identité n’est demandée, collectée ni stockée.</strong> Seules vos coordonnées de contact et les informations nécessaires à la réalisation et à la facturation de votre site web sont traitées.
                </p>
                <p>
                  <span className="font-semibold text-[#111111] dark:text-white">• Paiement fractionné en 3 tranches encadré par contrat écrit MIDEESSI ACCÈS :</span>{' '}
                  conformément aux articles 383 et 389 du Code du Numérique (exécution contractuelle, consentement explicite et prévention de la fraude), la collecte est strictement limitée au type, au numéro et à la photo (JPG, PNG ou WebP uniquement) d’une pièce d’identité en cours de validité (CIP, CNI ou Passeport).
                </p>
                <ul className="list-disc list-inside space-y-1.5 text-sm">
                  <li>
                    <strong>Filigrane APDP automatique avant envoi :</strong> toute photo de pièce reçoit côté navigateur un filigrane diagonal indélébile <em>« USAGE EXCLUSIF MIDEESSI ACCÈS — MIDEESSI TECH SARL »</em> daté du jour. Les fichiers PDF non filigranés sont bloqués.
                  </li>
                  <li>
                    <strong>Coffre privé chiffré &amp; accès 60 secondes journalisé :</strong> stockage dans un espace privé non public (<code>acces-kyc-documents</code>) cloisonné par compte authentifié. La consultation par un administrateur habilité s’effectue exclusivement par URL signée temporaire expirant après 60 secondes, enregistrée dans un journal d’audit dédié.
                  </li>
                  <li>
                    <strong>Purge définitive garantie :</strong> la copie de la pièce d’identité est supprimée définitivement au plus tard <strong>six (6) mois après le règlement intégral du solde</strong> (ou sous 30 jours pour un dossier annulé ou sans démarrage ; conservation prolongée uniquement le temps strictement nécessaire en cas de contentieux en cours).
                  </li>
                </ul>
              </div>
            </div>

            <div>
              <h3 className="font-bold text-lg text-[#191970] dark:text-white mb-2">
                Autres données collectées sur mideessi.com
              </h3>
              <ul className="list-disc list-inside space-y-2">
                <li>
                  <span className="font-semibold">Création de compte client :</span> Email, nom complet, téléphone, mot de passe chiffré ou identifiant OAuth Google.
                </li>
                <li>
                  <span className="font-semibold">Preuves de signature électronique (Livre II, Loi n° 2017-20) :</span> Empreinte cryptographique SHA-256 du contrat, horodatage serveur UTC, adresse IP, User-Agent et tracé de signature.
                </li>
                <li>
                  <span className="font-semibold">Achat de guides PDF ou formations :</span> Nom, email, téléphone WhatsApp et références de paiement Mobile Money traitées via nos partenaires agréés.
                </li>
                <li>
                  <span className="font-semibold">Newsletter &amp; mesure d’audience :</span> Email (sur consentement explicite), cookies techniques et événements de mesure d’audience (Meta Pixel / Conversions API et analytics configurés).
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold text-lg text-[#191970] dark:text-white mb-2">
                Finalités &amp; Bases légales (Articles 383 et 389 du Code du Numérique)
              </h3>
              <ul className="list-disc list-inside space-y-2">
                <li>Exécution de nos contrats de prestation web, maintenance SLA, formations et livraisons numériques.</li>
                <li>Consentement explicite et libre pour la prospection, la newsletter, les cookies non essentiels et le dépôt de pièce filigranée MIDEESSI ACCÈS.</li>
                <li>Obligations légales comptables, fiscales et commerciales en République du Bénin et dans l’espace OHADA.</li>
                <li>Intérêt légitime de sécurisation de la plateforme, prévention de la fraude et défense de nos droits en justice.</li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold text-lg text-[#191970] dark:text-white mb-2">
                Durées maximales de conservation
              </h3>
              <ul className="list-disc list-inside space-y-2">
                <li>
                  <span className="font-semibold">Pièce d’identité MIDEESSI ACCÈS :</span> au plus tard <strong>6 mois après le règlement intégral du solde</strong> (30 jours pour les dossiers abandonnés sans premier versement).
                </li>
                <li>
                  <span className="font-semibold">Contrats signés &amp; journaux probatoires (SHA-256) :</span> 5 ans à compter de la fin de la relation contractuelle (prescription commerciale OHADA).
                </li>
                <li>
                  <span className="font-semibold">Factures &amp; pièces comptables :</span> 10 ans conformément aux obligations comptables SYSCOHADA et fiscales au Bénin.
                </li>
                <li>
                  <span className="font-semibold">Comptes clients &amp; prospection :</span> durée d’activité du compte (anonymisation après 24 mois d’inactivité hors archives légales) ; 3 ans maximum après le dernier contact prospect ou jusqu’au désabonnement.
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold text-lg text-[#191970] dark:text-white mb-2">
                Destinataires &amp; Confidentialité
              </h3>
              <p className="mb-2">
                Vos données personnelles ne sont jamais vendues ni louées. Elles sont accessibles uniquement aux membres habilités de MIDEESSI TECH S.A.R.L. et à nos sous-traitants techniques strictement nécessaires (hébergement Netlify, base et stockage chiffré Supabase, passerelles de paiement agréées, cabinet comptable et, en cas de litige uniquement, conseil juridique ou commissaire de justice).
              </p>
            </div>

            <div>
              <h3 className="font-bold text-lg text-[#191970] dark:text-white mb-2">
                Vos droits (Articles 437 et suivants du Code du Numérique)
              </h3>
              <p className="mb-3">
                Conformément au Livre V de la Loi n° 2017-20, vous disposez des droits suivants :
              </p>
              <ul className="list-disc list-inside space-y-2">
                <li><span className="font-semibold">Droit d’accès</span> à l’ensemble des données détenues vous concernant.</li>
                <li><span className="font-semibold">Droit de rectification</span> de toute information inexacte ou incomplète.</li>
                <li><span className="font-semibold">Droit à l’effacement et à l’oubli numérique</span> (hors obligations légales de conservation fiscale/comptable ou recouvrement en cours).</li>
                <li><span className="font-semibold">Droit d’opposition, de limitation du traitement et de portabilité</span> de vos données.</li>
                <li><span className="font-semibold">Droit de retrait du consentement</span> à tout moment pour les traitements fondés sur celui-ci.</li>
              </ul>
            </div>

            <div id="cookies" className="scroll-mt-24">
              <h3 className="font-bold text-lg text-[#191970] dark:text-white mb-2">
                Cookies &amp; traceurs (APDP Bénin / RGPD)
              </h3>
              <p className="mb-3">
                Ce site utilise trois catégories de traceurs : des <strong>cookies essentiels</strong> (toujours actifs pour la session et la sécurité des contrats), des cookies de <strong>mesure d’audience</strong> (Google Analytics / Consent Mode v2) et des traceurs de <strong>publicité &amp; mesure Meta</strong> (Meta Pixel &amp; Conversions API). Les cookies non essentiels ne sont activés qu’avec votre accord explicite, conservé pendant 6 mois.
              </p>
              <button
                type="button"
                onClick={openCookiePreferences}
                className="inline-flex items-center justify-center rounded-full border border-[#191970] text-[#191970] dark:border-[#ffd700] dark:text-[#ffd700] px-4 py-2 text-xs sm:text-sm font-medium hover:bg-[#F3F4F6] dark:hover:bg-gray-800 transition-colors"
              >
                Modifier mes préférences cookies
              </button>
            </div>

            <div>
              <h3 className="font-bold text-lg text-[#191970] dark:text-white mb-2">
                Exercer vos droits &amp; Recours APDP Bénin
              </h3>
              <p>
                Pour exercer vos droits, écrivez à{' '}
                <a
                  href="mailto:contact@mideessi.com"
                  className="text-[#191970] dark:text-[#ffd700] font-semibold underline"
                >
                  contact@mideessi.com
                </a>{' '}
                (objet : <em>[APDP - Exercice de droits]</em>) ou par courrier déposé au siège social (Îlot 1953, Parcelle O, Zogbo, Cotonou). Nous vérifions votre identité via l’email authentifié de votre compte (sans exiger de nouvelle pièce d’identité sauf doute raisonnable) et répondons dans un délai maximum de <strong>30 jours calendaires</strong>. En cas de réponse insatisfaisante, vous disposez du droit d’introduire une réclamation auprès de l’<strong>APDP Bénin</strong> (<a href="https://apdp.bj" target="_blank" rel="noopener noreferrer" className="text-[#191970] dark:text-[#ffd700] underline">https://apdp.bj</a>).
              </p>
            </div>
          </div>
        </section>

        {/* Conditions d'utilisation */}
        <section id="conditions">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-1 h-8 bg-[#ffd700]" />
            <h2 className="text-2xl sm:text-3xl font-bold text-[#191970] dark:text-white">
              Conditions générales d’utilisation
            </h2>
          </div>

          <div className="space-y-6 text-gray-700 dark:text-gray-300 leading-relaxed">
            <div>
              <h3 className="font-bold text-lg text-[#191970] dark:text-white mb-2">
                Acceptation des conditions
              </h3>
              <p>
                En accédant à <code className="text-sm">mideessi.com</code> et en utilisant ses services, vous acceptez les présentes conditions générales d’utilisation. Les commandes de sites web, applications ou formules MIDEESSI ACCÈS sont en outre régies par le contrat écrit spécifique validé lors de la commande.
              </p>
            </div>

            <div>
              <h3 className="font-bold text-lg text-[#191970] dark:text-white mb-2">
                Utilisation loyale du site
              </h3>
              <ul className="list-disc list-inside space-y-2">
                <li>Utiliser le site exclusivement à des fins licites et conformes à l’ordre public.</li>
                <li>Ne pas tenter d’accéder sans autorisation aux systèmes, comptes clients ou documents protégés.</li>
                <li>Ne pas collecter ni extraire de données personnelles sans autorisation.</li>
                <li>Respecter les droits de propriété intellectuelle de MIDEESSI TECH S.A.R.L. et de ses partenaires.</li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold text-lg text-[#191970] dark:text-white mb-2">
                Commandes, paiements &amp; preuve électronique
              </h3>
              <ul className="list-disc list-inside space-y-2">
                <li>Les tarifs sont exprimés en Francs CFA (FCFA / XOF).</li>
                <li>Les prestations web peuvent être réglées au comptant (50 % au démarrage, 50 % à la livraison) ou selon un paiement fractionné en 3 tranches encadré par contrat écrit MIDEESSI ACCÈS au même tarif forfaitaire ferme.</li>
                <li>Les signatures électroniques horodatées et empreintes SHA-256 enregistrées sur mideessi.com ont force probante conformément au Livre II de la Loi n° 2017-20 portant Code du Numérique du Bénin.</li>
                <li>Les guides PDF et formations numériques achetés sont strictement réservés à un usage personnel.</li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold text-lg text-[#191970] dark:text-white mb-2">
                Droit applicable et juridiction compétente
              </h3>
              <p>
                Les présentes mentions légales, la politique de confidentialité et les conditions d’utilisation sont régies par le droit positif de la <strong>République du Bénin</strong> et les <strong>Actes uniformes OHADA</strong>. À défaut de règlement amiable sous 15 jours, tout litige commercial relève de la compétence exclusive du <strong>Tribunal de Commerce de Cotonou</strong> (et des juridictions compétentes de Cotonou pour les litiges civils).
              </p>
            </div>

            <div className="mt-8 p-5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 border-l-4 border-l-[#ffd700] rounded-xl">
              <p className="text-sm sm:text-base text-[#111111] dark:text-white">
                <span className="font-bold">Dernière mise à jour :</span> 25 décembre 2026
              </p>
              <p className="text-sm mt-2 text-gray-600 dark:text-gray-300">
                MIDEESSI TECH S.A.R.L. · RCCM RB/COT/26 B 43411 · IFU 3202688549855 ·{' '}
                <a
                  href="mailto:contact@mideessi.com"
                  className="text-[#191970] dark:text-[#ffd700] font-semibold underline"
                >
                  contact@mideessi.com
                </a>
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Legal;
