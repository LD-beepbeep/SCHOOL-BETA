import { getApps } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore, collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

(() => {
/* ================================================================
   StudentOS — settings-search-widgets.js   Major Update  v1.0
   ================================================================
   NEW FEATURES:
   1. Settings → fullscreen with sidebar subpages (replaces modal)
   2. Feedback button → lars.dehairs@gmail.com + Firestore log
   3. More settings: auto-dark, compact mode, show seconds,
      daily goal, grade scale, confetti on task done, custom bg image
   4. Weather Widget (Open-Meteo, no API key, auto-detects location)
   5. Formula Library (120+ built-in formulas by subject, searchable)
      + "Browse Library" button in formula tab
   6. New Dashboard Widgets: Weather, Quote of the Day, Study Habits
   7. Forum Light Mode — fixed via early-ui.css + CSS injections
   8. Mobile bottom nav pill improvements
   9. Various UI bug fixes

   ADD TO index.html (bottom of <body>, after all other scripts):
   <link rel="stylesheet" href="early-ui.css">
   <script type="module" src="settings-search-widgets.js"></script>
   ================================================================ */




/* ── Firebase ── */
let _auth = null, _db = null, _uid = null, _uName = '';
(function _boot() {
    const apps = getApps();
    if (!apps.length) { setTimeout(_boot, 200); return; }
    _auth = getAuth(apps[0]);
    _db   = getFirestore(apps[0]);
    onAuthStateChanged(_auth, u => {
        _uid   = u ? u.uid  : null;
        _uName = u ? (u.displayName || u.email || '') : '';
    });
})();

/* ── Helpers ── */
function _esc(s) { const d = document.createElement('div'); d.textContent = s||''; return d.innerHTML; }
function _p9id() { return 'p9_' + Math.random().toString(36).slice(2, 10); }
function _lsGet(k, def) {
    try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : def; }
    catch { return def; }
}
function _lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
window._lsSet = _lsSet; if (typeof _lsGet === 'function') window._lsGet = _lsGet;
function _dbGet(k, def) {
    if (window.DB && typeof window.DB.get === 'function') return window.DB.get(k, def);
    return _lsGet(k, def);
}
function _dbSet(k, v) {
    if (window.DB && typeof window.DB.set === 'function') window.DB.set(k, v);
    else _lsSet(k, v);
}
function _toast(msg, err = false) {
    const t = document.getElementById('sos-toast');
    if (!t) return;
    t.textContent = msg;
    t.style.background = err ? '#ef4444' : '';
    t.classList.add('show');
    setTimeout(() => { t.classList.remove('show'); t.style.background = ''; }, 3400);
}

/* ================================================================
   SECTION 1 — FORMULA LIBRARY DATABASE  (120+ formulas)
   ================================================================ */
const P9_FL_DB = [
    /* ─── MATH: Algebra ─── */
    { id:'fl01', subject:'Math', category:'Algebra', name:'Quadratic Formula',
      formula:'x = (-b ± √(b²-4ac)) / 2a',
      desc:'Solves ax² + bx + c = 0. Discriminant b²-4ac determines number of real roots.' },
    { id:'fl02', subject:'Math', category:'Algebra', name:'Distance Formula',
      formula:'d = √((x₂-x₁)² + (y₂-y₁)²)',
      desc:'Distance between two points (x₁,y₁) and (x₂,y₂) in a plane.' },
    { id:'fl03', subject:'Math', category:'Algebra', name:'Midpoint Formula',
      formula:'M = ((x₁+x₂)/2, (y₁+y₂)/2)',
      desc:'Coordinates of the midpoint between (x₁,y₁) and (x₂,y₂).' },
    { id:'fl04', subject:'Math', category:'Algebra', name:'Slope Formula',
      formula:'m = (y₂-y₁) / (x₂-x₁)',
      desc:'Rate of change of y with respect to x between two points.' },
    { id:'fl05', subject:'Math', category:'Algebra', name:'Slope-Intercept Form',
      formula:'y = mx + b',
      desc:'Equation of a line with slope m and y-intercept b.' },
    { id:'fl06', subject:'Math', category:'Algebra', name:'Point-Slope Form',
      formula:'y - y₁ = m(x - x₁)',
      desc:'Equation of a line through (x₁,y₁) with slope m.' },
    { id:'fl07', subject:'Math', category:'Algebra', name:'Difference of Squares',
      formula:'a² - b² = (a+b)(a-b)',
      desc:'Factoring pattern for the difference of two perfect squares.' },
    { id:'fl08', subject:'Math', category:'Algebra', name:'Perfect Square Trinomial',
      formula:'(a±b)² = a² ± 2ab + b²',
      desc:'Expansion of a binomial squared.' },
    { id:'fl09', subject:'Math', category:'Algebra', name:'Sum/Diff of Cubes',
      formula:'a³±b³ = (a±b)(a²∓ab+b²)',
      desc:'Factoring pattern for sum or difference of two cubes.' },
    { id:'fl10', subject:'Math', category:'Algebra', name:'Logarithm Properties',
      formula:'log(ab)=log a+log b | log(a/b)=log a-log b | log(aⁿ)=n·log a',
      desc:'Core rules for manipulating logarithms (any consistent base).' },
    { id:'fl11', subject:'Math', category:'Algebra', name:'Change of Base',
      formula:'log_b(x) = ln(x) / ln(b) = log(x) / log(b)',
      desc:'Convert logarithm from one base to another.' },
    { id:'fl12', subject:'Math', category:'Algebra', name:'Compound Interest',
      formula:'A = P(1 + r/n)^(nt)',
      desc:'A = final amount, P = principal, r = annual rate, n = compoundings/year, t = years.' },
    { id:'fl13', subject:'Math', category:'Algebra', name:'Simple Interest',
      formula:'I = Prt',
      desc:'I = interest, P = principal, r = annual rate, t = time in years.' },
    /* ─── MATH: Geometry ─── */
    { id:'fl14', subject:'Math', category:'Geometry', name:'Pythagorean Theorem',
      formula:'a² + b² = c²',
      desc:'In a right triangle, c is the hypotenuse, a and b are the legs.' },
    { id:'fl15', subject:'Math', category:'Geometry', name:'Area of Circle',
      formula:'A = πr²',
      desc:'r = radius. Circumference: C = 2πr.' },
    { id:'fl16', subject:'Math', category:'Geometry', name:'Area of Triangle',
      formula:'A = ½bh',
      desc:'b = base, h = perpendicular height. Also A = ½ab sin(C).' },
    { id:'fl17', subject:'Math', category:'Geometry', name:'Area of Trapezoid',
      formula:'A = ½(a+b)h',
      desc:'a, b = parallel sides (bases), h = height between them.' },
    { id:'fl18', subject:'Math', category:'Geometry', name:'Volume of Sphere',
      formula:'V = (4/3)πr³',
      desc:'Surface area of sphere: A = 4πr².' },
    { id:'fl19', subject:'Math', category:'Geometry', name:'Volume of Cylinder',
      formula:'V = πr²h',
      desc:'Lateral surface area: 2πrh. Total surface area: 2πr(r+h).' },
    { id:'fl20', subject:'Math', category:'Geometry', name:'Volume of Cone',
      formula:'V = (1/3)πr²h',
      desc:'Slant height l: l = √(r²+h²). Lateral surface: πrl.' },
    { id:'fl21', subject:'Math', category:'Geometry', name:'Volume of Pyramid',
      formula:'V = (1/3) × Base Area × h',
      desc:'h = perpendicular height from base to apex.' },
    { id:'fl22', subject:'Math', category:'Geometry', name:'Sum of Interior Angles',
      formula:'S = (n - 2) × 180°',
      desc:'n = number of sides. Each interior angle of a regular polygon: S/n.' },
    { id:'fl23', subject:'Math', category:'Geometry', name:"Heron's Formula",
      formula:'A = √(s(s-a)(s-b)(s-c)) where s = (a+b+c)/2',
      desc:'Area of a triangle when all three side lengths a, b, c are known.' },
    /* ─── MATH: Trigonometry ─── */
    { id:'fl24', subject:'Math', category:'Trigonometry', name:'SOH-CAH-TOA',
      formula:'sin θ = opp/hyp | cos θ = adj/hyp | tan θ = opp/adj',
      desc:'Basic definitions of trig ratios in a right triangle.' },
    { id:'fl25', subject:'Math', category:'Trigonometry', name:'Pythagorean Identity',
      formula:'sin²θ + cos²θ = 1',
      desc:'Also: 1 + tan²θ = sec²θ and 1 + cot²θ = csc²θ.' },
    { id:'fl26', subject:'Math', category:'Trigonometry', name:'Law of Sines',
      formula:'a/sin A = b/sin B = c/sin C',
      desc:'Relates sides to opposite angles. Useful for non-right triangles.' },
    { id:'fl27', subject:'Math', category:'Trigonometry', name:'Law of Cosines',
      formula:'c² = a² + b² - 2ab cos C',
      desc:'Generalization of Pythagorean theorem for any triangle.' },
    { id:'fl28', subject:'Math', category:'Trigonometry', name:'Double Angle Formulas',
      formula:'sin 2θ = 2 sin θ cos θ | cos 2θ = cos²θ - sin²θ',
      desc:'Expand sin and cos of 2θ. Also cos 2θ = 1-2sin²θ = 2cos²θ-1.' },
    { id:'fl29', subject:'Math', category:'Trigonometry', name:'Sum-to-Product',
      formula:'sin A + sin B = 2 sin((A+B)/2) cos((A-B)/2)',
      desc:'Also: cos A + cos B = 2 cos((A+B)/2) cos((A-B)/2).' },
    /* ─── MATH: Calculus ─── */
    { id:'fl30', subject:'Math', category:'Calculus', name:'Limit Definition of Derivative',
      formula:"f'(x) = lim[h→0] (f(x+h)-f(x))/h",
      desc:'Formal definition. f must be continuous and differentiable at x.' },
    { id:'fl31', subject:'Math', category:'Calculus', name:'Power Rule',
      formula:"d/dx[xⁿ] = nxⁿ⁻¹",
      desc:'Most-used differentiation rule. Works for any real n.' },
    { id:'fl32', subject:'Math', category:'Calculus', name:'Product Rule',
      formula:"(fg)' = f'g + fg'",
      desc:'Derivative of a product of two functions.' },
    { id:'fl33', subject:'Math', category:'Calculus', name:'Quotient Rule',
      formula:"(f/g)' = (f'g - fg') / g²",
      desc:'Derivative of a quotient. g ≠ 0.' },
    { id:'fl34', subject:'Math', category:'Calculus', name:'Chain Rule',
      formula:"d/dx[f(g(x))] = f'(g(x)) · g'(x)",
      desc:'Derivative of composite functions. Work inside-out.' },
    { id:'fl35', subject:'Math', category:'Calculus', name:'Integration by Parts',
      formula:'∫u dv = uv - ∫v du',
      desc:'Choose u and dv using LIATE: Logs, Inverse trig, Algebraic, Trig, Exponential.' },
    { id:'fl36', subject:'Math', category:'Calculus', name:'Fundamental Theorem of Calculus',
      formula:'∫[a,b] f(x)dx = F(b) - F(a) where F\'(x) = f(x)',
      desc:'Connects differentiation and integration. F is any antiderivative of f.' },
    { id:'fl37', subject:'Math', category:'Calculus', name:"Euler's Number e",
      formula:'e = lim[n→∞](1+1/n)ⁿ ≈ 2.71828 | d/dx[eˣ] = eˣ | ∫eˣdx = eˣ+C',
      desc:'The base of natural logarithm. Unique: derivative equals itself.' },
    /* ─── MATH: Statistics ─── */
    { id:'fl38', subject:'Math', category:'Statistics', name:'Mean (Average)',
      formula:'x̄ = (Σxᵢ) / n',
      desc:'Sum of all values divided by count. Sensitive to outliers.' },
    { id:'fl39', subject:'Math', category:'Statistics', name:'Variance (Population)',
      formula:'σ² = Σ(xᵢ - μ)² / N',
      desc:'Average squared deviation from mean. Sample variance uses N-1.' },
    { id:'fl40', subject:'Math', category:'Statistics', name:'Standard Deviation',
      formula:'σ = √(Σ(xᵢ - μ)² / N)',
      desc:'Square root of variance. Measures spread in the same units as data.' },
    { id:'fl41', subject:'Math', category:'Statistics', name:'Z-Score',
      formula:'z = (x - μ) / σ',
      desc:'How many standard deviations x is from the mean μ.' },
    { id:'fl42', subject:'Math', category:'Statistics', name:'Combinations',
      formula:'C(n,r) = n! / (r!(n-r)!)',
      desc:'Number of ways to choose r items from n without regard to order.' },
    { id:'fl43', subject:'Math', category:'Statistics', name:'Permutations',
      formula:'P(n,r) = n! / (n-r)!',
      desc:'Number of ordered arrangements of r items chosen from n.' },
    { id:'fl44', subject:'Math', category:'Statistics', name:'Arithmetic Series Sum',
      formula:'Sₙ = n/2 × (a₁ + aₙ) = n/2 × (2a₁ + (n-1)d)',
      desc:'Sum of n terms. a₁ = first term, d = common difference.' },
    { id:'fl45', subject:'Math', category:'Statistics', name:'Geometric Series Sum',
      formula:'Sₙ = a₁(1 - rⁿ) / (1 - r)  [r ≠ 1]',
      desc:'Sum of n terms with ratio r. Infinite sum (|r|<1): S = a₁/(1-r).' },

    /* ─── PHYSICS: Mechanics ─── */
    { id:'fl46', subject:'Physics', category:'Mechanics', name:"Newton's 2nd Law",
      formula:'F = ma',
      desc:'Net force = mass × acceleration. SI units: newtons (N = kg·m/s²).' },
    { id:'fl47', subject:'Physics', category:'Mechanics', name:'Kinematic Eq. 1',
      formula:'v = u + at',
      desc:'v = final velocity, u = initial velocity, a = acceleration, t = time.' },
    { id:'fl48', subject:'Physics', category:'Mechanics', name:'Kinematic Eq. 2',
      formula:'s = ut + ½at²',
      desc:'s = displacement. Assumes constant acceleration.' },
    { id:'fl49', subject:'Physics', category:'Mechanics', name:'Kinematic Eq. 3',
      formula:'v² = u² + 2as',
      desc:'Time-independent kinematic equation.' },
    { id:'fl50', subject:'Physics', category:'Mechanics', name:'Kinematic Eq. 4',
      formula:'s = ½(u + v)t',
      desc:'Displacement using average velocity (constant acceleration).' },
    { id:'fl51', subject:'Physics', category:'Mechanics', name:'Gravitational Force',
      formula:'F = Gm₁m₂ / r²',
      desc:'G = 6.674×10⁻¹¹ N·m²/kg². Attractive force between two masses.' },
    { id:'fl52', subject:'Physics', category:'Mechanics', name:'Weight',
      formula:'W = mg',
      desc:'g ≈ 9.81 m/s² near Earth\'s surface. Weight is a force (newtons).' },
    { id:'fl53', subject:'Physics', category:'Mechanics', name:'Kinetic Energy',
      formula:'KE = ½mv²',
      desc:'Energy of motion. m = mass, v = speed. Units: joules (J).' },
    { id:'fl54', subject:'Physics', category:'Mechanics', name:'Gravitational PE',
      formula:'PE = mgh',
      desc:'Near Earth\'s surface. h = height above reference point.' },
    { id:'fl55', subject:'Physics', category:'Mechanics', name:'Work-Energy Theorem',
      formula:'W = ΔKE = F·d·cos θ',
      desc:'Net work done equals change in kinetic energy. θ = angle between F and d.' },
    { id:'fl56', subject:'Physics', category:'Mechanics', name:'Momentum',
      formula:'p = mv',
      desc:'Vector quantity. Units: kg·m/s. Conserved in closed systems.' },
    { id:'fl57', subject:'Physics', category:'Mechanics', name:'Impulse',
      formula:'J = Ft = Δp',
      desc:'Change in momentum equals force × time.' },
    { id:'fl58', subject:'Physics', category:'Mechanics', name:'Centripetal Acceleration',
      formula:'aₓ = v²/r',
      desc:'Directed toward center. Centripetal force: Fₓ = mv²/r.' },
    { id:'fl59', subject:'Physics', category:'Mechanics', name:'Power',
      formula:'P = W/t = Fv',
      desc:'Rate of doing work. Units: watts (W = J/s).' },
    { id:'fl60', subject:'Physics', category:'Mechanics', name:'Hooke\'s Law',
      formula:'F = -kx',
      desc:'Restoring force of a spring. k = spring constant, x = displacement.' },
    /* ─── PHYSICS: Electricity ─── */
    { id:'fl61', subject:'Physics', category:'Electricity', name:"Ohm's Law",
      formula:'V = IR',
      desc:'V = voltage (V), I = current (A), R = resistance (Ω).' },
    { id:'fl62', subject:'Physics', category:'Electricity', name:'Electric Power',
      formula:'P = IV = I²R = V²/R',
      desc:'Power dissipated in a resistor. Units: watts.' },
    { id:'fl63', subject:'Physics', category:'Electricity', name:'Resistors in Series',
      formula:'R_total = R₁ + R₂ + R₃ + …',
      desc:'Same current through each. Voltages add up.' },
    { id:'fl64', subject:'Physics', category:'Electricity', name:'Resistors in Parallel',
      formula:'1/R_total = 1/R₁ + 1/R₂ + 1/R₃ + …',
      desc:'Same voltage across each. Currents add up.' },
    { id:'fl65', subject:'Physics', category:'Electricity', name:"Coulomb's Law",
      formula:'F = kq₁q₂ / r²',
      desc:'k = 8.99×10⁹ N·m²/C². Electrostatic force between charges q₁ and q₂.' },
    { id:'fl66', subject:'Physics', category:'Electricity', name:'Electric Field',
      formula:'E = F/q = kQ/r²',
      desc:'Force per unit positive charge. Units: N/C or V/m.' },
    { id:'fl67', subject:'Physics', category:'Electricity', name:'Capacitance',
      formula:'C = Q/V | E = ½CV²',
      desc:'C in farads. Energy stored in a capacitor.' },
    /* ─── PHYSICS: Waves & Optics ─── */
    { id:'fl68', subject:'Physics', category:'Waves', name:'Wave Speed',
      formula:'v = fλ',
      desc:'v = wave speed, f = frequency (Hz), λ = wavelength (m).' },
    { id:'fl69', subject:'Physics', category:'Waves', name:'Period & Frequency',
      formula:'T = 1/f',
      desc:'T = period in seconds. f = frequency in hertz.' },
    { id:'fl70', subject:'Physics', category:'Waves', name:'Doppler Effect',
      formula:'f_obs = f_src × (v ± v_obs) / (v ∓ v_src)',
      desc:'Apparent frequency change due to relative motion. + when approaching.' },
    { id:'fl71', subject:'Physics', category:'Waves', name:"Snell's Law",
      formula:'n₁ sin θ₁ = n₂ sin θ₂',
      desc:'Refraction at a boundary. n = refractive index. n = c/v.' },
    { id:'fl72', subject:'Physics', category:'Waves', name:'Thin Lens Equation',
      formula:'1/f = 1/dₒ + 1/dᵢ | m = -dᵢ/dₒ',
      desc:'f = focal length, dₒ = object dist, dᵢ = image dist, m = magnification.' },
    /* ─── PHYSICS: Thermodynamics ─── */
    { id:'fl73', subject:'Physics', category:'Thermodynamics', name:'Ideal Gas Law',
      formula:'PV = nRT',
      desc:'P = pressure, V = volume, n = moles, R = 8.314 J/(mol·K), T = temperature in K.' },
    { id:'fl74', subject:'Physics', category:'Thermodynamics', name:'First Law of Thermodynamics',
      formula:'ΔU = Q - W',
      desc:'Change in internal energy = heat added minus work done by the system.' },
    { id:'fl75', subject:'Physics', category:'Thermodynamics', name:'Heat Transfer (Conduction)',
      formula:'Q = mcΔT',
      desc:'m = mass, c = specific heat capacity, ΔT = temperature change.' },
    { id:'fl76', subject:'Physics', category:'Thermodynamics', name:'Thermal Expansion',
      formula:'ΔL = αL₀ΔT',
      desc:'α = coefficient of linear expansion. Volume expansion: ΔV = βV₀ΔT.' },
    /* ─── PHYSICS: Modern ─── */
    { id:'fl77', subject:'Physics', category:'Modern Physics', name:'Mass-Energy Equivalence',
      formula:'E = mc²',
      desc:'c = 3×10⁸ m/s (speed of light). Energy released in nuclear reactions.' },
    { id:'fl78', subject:'Physics', category:'Modern Physics', name:'Photoelectric Effect',
      formula:'E_k = hf - φ',
      desc:'h = 6.626×10⁻³⁴ J·s (Planck\'s constant), f = frequency, φ = work function.' },
    { id:'fl79', subject:'Physics', category:'Modern Physics', name:'de Broglie Wavelength',
      formula:'λ = h / p = h / (mv)',
      desc:'Wave-particle duality. Every moving particle has an associated wavelength.' },
    { id:'fl80', subject:'Physics', category:'Modern Physics', name:'Half-Life',
      formula:'N(t) = N₀ × (½)^(t/t½)',
      desc:'t½ = half-life. Also: N(t) = N₀ e^(-λt) where λ = ln2/t½.' },

    /* ─── CHEMISTRY ─── */
    { id:'fl81', subject:'Chemistry', category:'Stoichiometry', name:'Moles & Molar Mass',
      formula:'n = m / M | n = V/22.4 (STP)',
      desc:'n = moles, m = mass in grams, M = molar mass in g/mol.' },
    { id:'fl82', subject:'Chemistry', category:'Stoichiometry', name:'Molarity',
      formula:'C = n / V',
      desc:'C = molar concentration (mol/L or M), n = moles, V = volume in litres.' },
    { id:'fl83', subject:'Chemistry', category:'Stoichiometry', name:'Percent Yield',
      formula:'% yield = (actual yield / theoretical yield) × 100%',
      desc:'Theoretical yield is the maximum possible from stoichiometry.' },
    { id:'fl84', subject:'Chemistry', category:'Gas Laws', name:"Boyle's Law",
      formula:'P₁V₁ = P₂V₂  (constant T, n)',
      desc:'Pressure and volume are inversely proportional at constant temperature.' },
    { id:'fl85', subject:'Chemistry', category:'Gas Laws', name:"Charles's Law",
      formula:'V₁/T₁ = V₂/T₂  (constant P, n)',
      desc:'Volume proportional to absolute temperature. T must be in Kelvin.' },
    { id:'fl86', subject:'Chemistry', category:'Gas Laws', name:'Combined Gas Law',
      formula:'P₁V₁/T₁ = P₂V₂/T₂',
      desc:'Combines Boyle\'s and Charles\'s laws for a fixed amount of gas.' },
    { id:'fl87', subject:'Chemistry', category:'Gas Laws', name:"Dalton's Law",
      formula:'P_total = P₁ + P₂ + P₃ + …',
      desc:'Total pressure of a gas mixture equals the sum of partial pressures.' },
    { id:'fl88', subject:'Chemistry', category:'Thermochem', name:'Gibbs Free Energy',
      formula:'ΔG = ΔH - TΔS',
      desc:'ΔG < 0: spontaneous. ΔH = enthalpy change, ΔS = entropy change, T in K.' },
    { id:'fl89', subject:'Chemistry', category:'Thermochem', name:"Hess's Law",
      formula:'ΔH_rxn = Σ ΔH_f(products) - Σ ΔH_f(reactants)',
      desc:'Enthalpy is a state function; total ΔH is path-independent.' },
    { id:'fl90', subject:'Chemistry', category:'Acid-Base', name:'pH and pOH',
      formula:'pH = -log[H⁺] | pOH = -log[OH⁻] | pH + pOH = 14',
      desc:'At 25°C. [H⁺][OH⁻] = 10⁻¹⁴ = Kw (water equilibrium constant).' },
    { id:'fl91', subject:'Chemistry', category:'Acid-Base', name:'Henderson-Hasselbalch',
      formula:'pH = pKa + log([A⁻]/[HA])',
      desc:'Buffer pH. [A⁻] = conjugate base, [HA] = weak acid. pKa = -log(Ka).' },
    { id:'fl92', subject:'Chemistry', category:'Kinetics', name:'Arrhenius Equation',
      formula:'k = A · e^(-Ea / RT)',
      desc:'k = rate constant, Ea = activation energy, R = 8.314 J/(mol·K), T in K.' },
    { id:'fl93', subject:'Chemistry', category:'Kinetics', name:'Beer-Lambert Law',
      formula:'A = εcl',
      desc:'A = absorbance, ε = molar absorptivity, c = concentration, l = path length.' },
    { id:'fl94', subject:'Chemistry', category:'Electrochemistry', name:'Nernst Equation',
      formula:'E = E° - (RT/nF) ln Q',
      desc:'Cell potential under non-standard conditions. F = 96485 C/mol (Faraday).' },
    { id:'fl95', subject:'Chemistry', category:'Electrochemistry', name:'Cell Potential',
      formula:'E°_cell = E°_cathode - E°_anode',
      desc:'Spontaneous reaction when E° > 0. Related to ΔG: ΔG = -nFE.' },

    /* ─── BIOLOGY ─── */
    { id:'fl96', subject:'Biology', category:'Genetics', name:'Hardy-Weinberg Equilibrium',
      formula:'p + q = 1 | p² + 2pq + q² = 1',
      desc:'p = dominant allele frequency, q = recessive. Assumes no evolution.' },
    { id:'fl97', subject:'Biology', category:'Ecology', name:'Population Growth (Exponential)',
      formula:'dN/dt = rN | N(t) = N₀eʳᵗ',
      desc:'r = intrinsic growth rate, N = population size. Unlimited resources assumed.' },
    { id:'fl98', subject:'Biology', category:'Ecology', name:'Logistic Growth',
      formula:'dN/dt = rN(1 - N/K)',
      desc:'K = carrying capacity. Population levels off at K.' },
    { id:'fl99', subject:'Biology', category:'Ecology', name:'Net Primary Productivity',
      formula:'NPP = GPP - Respiration',
      desc:'Energy available to consumers after autotrophs use energy for metabolism.' },
    { id:'fl100', subject:'Biology', category:'Biochemistry', name:'Enzyme Kinetics (Michaelis-Menten)',
      formula:'v = V_max [S] / (Km + [S])',
      desc:'v = reaction rate, [S] = substrate concentration, Km = Michaelis constant.' },

    /* ─── ECONOMICS ─── */
    { id:'fl101', subject:'Economics', category:'Macroeconomics', name:'GDP (Expenditure)',
      formula:'GDP = C + I + G + (X - M)',
      desc:'C = consumption, I = investment, G = government spending, X-M = net exports.' },
    { id:'fl102', subject:'Economics', category:'Macroeconomics', name:'Inflation Rate',
      formula:'π = (CPI₂ - CPI₁) / CPI₁ × 100%',
      desc:'Percentage change in consumer price index over a period.' },
    { id:'fl103', subject:'Economics', category:'Microeconomics', name:'Price Elasticity of Demand',
      formula:'PED = % change in Qd / % change in P',
      desc:'|PED| > 1: elastic (responsive). |PED| < 1: inelastic.' },
    { id:'fl104', subject:'Economics', category:'Microeconomics', name:'Profit',
      formula:'Profit = Total Revenue - Total Cost | TR = P × Q',
      desc:'Maximum profit where Marginal Revenue = Marginal Cost.' },
    { id:'fl105', subject:'Economics', category:'Finance', name:'Present Value',
      formula:'PV = FV / (1 + r)ⁿ',
      desc:'Current worth of future cash flow. r = discount rate, n = periods.' },
    { id:'fl106', subject:'Economics', category:'Finance', name:'Future Value',
      formula:'FV = PV × (1 + r)ⁿ',
      desc:'Value of current investment at a future date with rate r over n periods.' },
    { id:'fl107', subject:'Economics', category:'Finance', name:'Break-Even Analysis',
      formula:'Break-Even Qty = Fixed Costs / (Price - Variable Cost per Unit)',
      desc:'Quantity at which total revenue equals total cost; zero profit.' },
];

/* Subject color map */
const P9_FL_COLORS = {
    Math:      { color: '#3b82f6', icon: 'fa-square-root-alt' },
    Physics:   { color: '#8b5cf6', icon: 'fa-atom' },
    Chemistry: { color: '#22c55e', icon: 'fa-flask' },
    Biology:   { color: '#f59e0b', icon: 'fa-dna' },
    Economics: { color: '#ec4899', icon: 'fa-chart-line' },
};
function _flMeta(subj) {
    return P9_FL_COLORS[subj] || { color: '#6b7280', icon: 'fa-circle-question' };
}

/* ================================================================
   SECTION 2 — WEATHER WIDGET
   ================================================================ */
const WMO_CODES = {
    0:  { label:'Clear Sky',       icon:'<i class="fa-solid fa-sun"></i>' },
    1:  { label:'Mainly Clear',    icon:'<i class="fa-solid fa-cloud-sun"></i>' },
    2:  { label:'Partly Cloudy',   icon:'<i class="fa-solid fa-cloud-sun"></i>' },
    3:  { label:'Overcast',        icon:'<i class="fa-solid fa-cloud"></i>' },
    45: { label:'Foggy',           icon:'<i class="fa-solid fa-smog"></i>' },
    48: { label:'Icy Fog',         icon:'<i class="fa-solid fa-smog"></i>' },
    51: { label:'Light Drizzle',   icon:'<i class="fa-solid fa-cloud-sun-rain"></i>' },
    53: { label:'Drizzle',         icon:'<i class="fa-solid fa-cloud-sun-rain"></i>' },
    55: { label:'Heavy Drizzle',   icon:'<i class="fa-solid fa-cloud-rain"></i>' },
    61: { label:'Light Rain',      icon:'<i class="fa-solid fa-cloud-rain"></i>' },
    63: { label:'Rain',            icon:'<i class="fa-solid fa-cloud-rain"></i>' },
    65: { label:'Heavy Rain',      icon:'<i class="fa-solid fa-cloud-rain"></i>' },
    71: { label:'Light Snow',      icon:'<i class="fa-solid fa-snowflake"></i>' },
    73: { label:'Snow',            icon:'<i class="fa-solid fa-snowflake"></i>' },
    75: { label:'Heavy Snow',      icon:'<i class="fa-solid fa-snowflake"></i>' },
    77: { label:'Snow Grains',     icon:'<i class="fa-solid fa-snowflake"></i>' },
    80: { label:'Showers',         icon:'<i class="fa-solid fa-cloud-sun-rain"></i>' },
    81: { label:'Rain Showers',    icon:'<i class="fa-solid fa-cloud-rain"></i>' },
    82: { label:'Heavy Showers',   icon:'<i class="fa-solid fa-cloud-bolt"></i>' },
    85: { label:'Snow Showers',    icon:'<i class="fa-solid fa-snowflake"></i>' },
    86: { label:'Heavy Snow Showers', icon:'<i class="fa-solid fa-snowflake"></i>' },
    95: { label:'Thunderstorm',    icon:'<i class="fa-solid fa-cloud-bolt"></i>' },
    96: { label:'Storm + Hail',    icon:'<i class="fa-solid fa-cloud-bolt"></i>' },
    99: { label:'Storm + Hail',    icon:'<i class="fa-solid fa-cloud-bolt"></i>' },
};
function _wmoInfo(code) {
    return WMO_CODES[code] || WMO_CODES[Math.floor(code/10)*10] || { label:'Unknown', icon:'<i class="fa-solid fa-temperature-half"></i>' };
}

let _weatherCache = null;
let _weatherCacheTime = 0;

async function _fetchWeather() {
    // Check cache (30 min)
    if (_weatherCache && (Date.now() - _weatherCacheTime < 30 * 60 * 1000)) {
        return _weatherCache;
    }
    // Get location
    const pos = await new Promise((res, rej) => {
        navigator.geolocation.getCurrentPosition(res, rej, { timeout: 8000 });
    });
    const { latitude: lat, longitude: lon } = pos.coords;
    // Fetch weather
    const [weatherRes, geoRes] = await Promise.all([
        fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&daily=weathercode,temperature_2m_max,temperature_2m_min,windspeed_10m_max&timezone=auto&forecast_days=5`),
        fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`, { headers: { 'Accept-Language': 'en' } })
    ]);
    const weather = await weatherRes.json();
    const geo = await geoRes.json();
    const city = geo.address?.city || geo.address?.town || geo.address?.village || geo.address?.county || 'Your Location';
    const result = { weather, city };
    _weatherCache = result;
    _weatherCacheTime = Date.now();
    _lsSet('p9_weather_cache', { data: result, time: _weatherCacheTime });
    return result;
}

function _renderWeatherWidget(container) {
    container.innerHTML = `<div class="weather-loading"><i class="fa-solid fa-circle-notch w-spin"></i><span>Locating…</span></div>`;
    // Try cache first
    const cached = _lsGet('p9_weather_cache', null);
    if (cached && (Date.now() - cached.time < 30 * 60 * 1000)) {
        _displayWeather(container, cached.data);
        return;
    }
    if (!navigator.geolocation) {
        container.innerHTML = `<div class="weather-error">Geolocation not supported in this browser.</div>`;
        return;
    }
    _fetchWeather()
        .then(data => _displayWeather(container, data))
        .catch(err => {
            if (err.code === 1) {
                container.innerHTML = `<div class="weather-error">Location access denied.<br><span onclick="_p9WeatherRetry(this)">Grant permission & retry</span></div>`;
            } else {
                container.innerHTML = `<div class="weather-error">Couldn't load weather.<br><span onclick="_p9WeatherRetry(this)">Retry</span></div>`;
            }
        });
}

window._p9WeatherRetry = function(el) {
    const container = el.closest('#widget-weather').querySelector('#weather-inner') || el.closest('[id]');
    _weatherCacheTime = 0;
    _lsSet('p9_weather_cache', null);
    _renderWeatherWidget(el.closest('.weather-error').parentElement);
};

function _displayWeather(container, { weather, city }) {
    const cw = weather.current_weather;
    const daily = weather.daily;
    const info = _wmoInfo(cw.weathercode);
    const isDay = cw.is_day !== 0;
    const dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    
    const forecastHtml = (daily.time || []).slice(1, 5).map((dateStr, i) => {
        const d = new Date(dateStr);
        const fi = _wmoInfo(daily.weathercode[i+1]);
        return `<div class="wfc">
            <div>${dayNames[d.getDay()]}</div>
            <div class="wfc-icon">${fi.icon}</div>
            <div class="wfc-hi">${Math.round(daily.temperature_2m_max[i+1])}°</div>
            <div class="wfc-lo">${Math.round(daily.temperature_2m_min[i+1])}°</div>
        </div>`;
    }).join('');

    const hiToday = daily.temperature_2m_max ? Math.round(daily.temperature_2m_max[0]) : '--';
    const loToday = daily.temperature_2m_min ? Math.round(daily.temperature_2m_min[0]) : '--';

    container.innerHTML = `
        <div class="weather-main">
            <div class="weather-icon-big">${info.icon}</div>
            <div>
                <div class="weather-temp-big">${Math.round(cw.temperature)}°C</div>
                <div class="weather-cond">${info.label}</div>
                <div class="weather-city"><i class="fa-solid fa-location-dot" style="font-size:.62rem;margin-right:3px;"></i>${_esc(city)}</div>
            </div>
        </div>
        <div class="weather-details">
            <div class="weather-detail"><i class="fa-solid fa-arrow-up"></i>${hiToday}° / <i class="fa-solid fa-arrow-down"></i>${loToday}°</div>
            <div class="weather-detail"><i class="fa-solid fa-wind"></i>${Math.round(cw.windspeed)} km/h</div>
        </div>
        ${forecastHtml ? `<div class="weather-forecast">${forecastHtml}</div>` : ''}
    `;
}

/* ================================================================
   SECTION 3 — QUOTE OF THE DAY WIDGET
   ================================================================ */
const P9_QUOTES = [
    { text: 'The secret of getting ahead is getting started.', author: 'Mark Twain' },
    { text: 'It always seems impossible until it\'s done.', author: 'Nelson Mandela' },
    { text: 'Education is the passport to the future, for tomorrow belongs to those who prepare for it today.', author: 'Malcolm X' },
    { text: 'The beautiful thing about learning is nobody can take it away from you.', author: 'B.B. King' },
    { text: 'An investment in knowledge pays the best interest.', author: 'Benjamin Franklin' },
    { text: 'Live as if you were to die tomorrow. Learn as if you were to live forever.', author: 'Mahatma Gandhi' },
    { text: 'The more that you read, the more things you will know.', author: 'Dr. Seuss' },
    { text: 'Try to learn something about everything and everything about something.', author: 'T.H. Huxley' },
    { text: 'Success is the sum of small efforts, repeated day in and day out.', author: 'Robert Collier' },
    { text: 'Perseverance is not a long race; it is many short races one after the other.', author: 'Walter Elliot' },
    { text: 'Motivation is what gets you started. Habit is what keeps you going.', author: 'Jim Ryun' },
    { text: 'You don\'t have to be great to start, but you have to start to be great.', author: 'Zig Ziglar' },
    { text: 'Do not wait to strike till the iron is hot; make it hot by striking.', author: 'William Butler Yeats' },
    { text: 'A person who never made a mistake never tried anything new.', author: 'Albert Einstein' },
    { text: 'The expert in anything was once a beginner.', author: 'Helen Hayes' },
    { text: 'Push yourself, because no one else is going to do it for you.', author: 'Unknown' },
    { text: 'Great things never came from comfort zones.', author: 'Neil Strauss' },
    { text: 'Dream it. Wish it. Do it.', author: 'Unknown' },
    { text: 'Wake up with determination. Go to bed with satisfaction.', author: 'Unknown' },
    { text: 'Do something today that your future self will thank you for.', author: 'Sean Patrick Flanery' },
    { text: 'Little things make big days.', author: 'Unknown' },
    { text: 'It\'s going to be hard, but hard is not impossible.', author: 'Unknown' },
    { text: 'First, solve the problem. Then, write the code.', author: 'John Johnson' },
    { text: 'Don\'t wish it were easier; wish you were better.', author: 'Jim Rohn' },
    { text: 'You are braver than you believe, and stronger than you seem.', author: 'A.A. Milne' },
];

function _getDailyQuote() {
    const day = Math.floor(Date.now() / 86400000);
    return P9_QUOTES[day % P9_QUOTES.length];
}

function _renderQuoteWidget(inner) {
    let q = _lsGet('p9_current_quote', null);
    if (!q) { q = _getDailyQuote(); _lsSet('p9_current_quote', q); }
    inner.innerHTML = `
        <div class="quote-text">"${_esc(q.text)}"</div>
        <div class="quote-author">— ${_esc(q.author)}</div>
    `;
}

window._p9QuoteRefresh = function(btn) {
    const idx = P9_QUOTES.findIndex(q => q.author === (btn.previousElementSibling?.textContent || '').replace('— ',''));
    const nextIdx = (Math.floor(Math.random() * P9_QUOTES.length));
    const q = P9_QUOTES[nextIdx];
    _lsSet('p9_current_quote', q);
    const inner = btn.closest('#widget-quote').querySelector('.quote-inner');
    if (inner) {
        inner.style.opacity = '0';
        setTimeout(() => {
            _renderQuoteWidget(inner);
            inner.style.transition = 'opacity .3s';
            inner.style.opacity = '1';
        }, 150);
    }
};

/* ================================================================
   SECTION 4 — STUDY HABIT TRACKER WIDGET
   ================================================================ */
function _getHabitData() {
    return _lsGet('p9_habits', []);
}
function _todayStr() {
    return new Date().toISOString().slice(0, 10);
}
function _updateHabitWidget(container) {
    const data = _getHabitData();
    const today = _todayStr();
    const todayDone = data.includes(today);
    const streak = _calcStreak(data);
    // Build last 28 days grid
    const dots = [];
    for (let i = 27; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i);
        const s = d.toISOString().slice(0, 10);
        dots.push(`<div class="habit-dot ${data.includes(s) ? 'on' : ''}" title="${s}"></div>`);
    }
    container.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
            <div>
                <div class="habit-streak-big">${streak}</div>
                <div class="habit-streak-lbl">day streak <i class="fa-solid fa-fire"></i></div>
            </div>
            <div style="text-align:right;">
                <div style="font-size:.78rem;font-weight:700;">${data.length}</div>
                <div style="font-size:.65rem;color:var(--text-muted);">total days</div>
            </div>
        </div>
        <div class="habit-bar">${dots.join('')}</div>
        <div class="habit-today-cta">
            <button class="habit-check-btn ${todayDone ? 'done' : ''}" 
                    onclick="_p9HabitCheck(this)" ${todayDone ? 'disabled' : ''}>
                ${todayDone ? '✓ Studied today!' : '✓ Mark today as studied'}
            </button>
        </div>
    `;
}

function _calcStreak(data) {
    if (!data.length) return 0;
    const sorted = [...data].sort().reverse();
    let streak = 0;
    const today = _todayStr();
    let check = today;
    for (const d of sorted) {
        if (d === check) { streak++; const dt = new Date(check); dt.setDate(dt.getDate()-1); check = dt.toISOString().slice(0,10); }
        else if (d < check) break;
    }
    return streak;
}

window._p9HabitCheck = function(btn) {
    const today = _todayStr();
    const data = _getHabitData();
    if (!data.includes(today)) {
        data.push(today);
        _lsSet('p9_habits', data);
        const container = btn.closest('#widget-habits').querySelector('.habit-inner');
        if (container) _updateHabitWidget(container);
        _toast('Great work! Day ' + _calcStreak(data) + ' streak!');
    }
};

/* ================================================================
   SECTION 5 — DOM INJECTION (Widgets)
   ================================================================ */
function _injectWidgets() {
    const grid = document.getElementById('widgets-grid');
    if (!grid) return;

    /* Weather widget */
    if (!document.getElementById('widget-weather')) {
        const ww = document.createElement('div');
        ww.className = 'col-span-1 min-card p-5 flex flex-col widget-item';
        ww.id = 'widget-weather'; ww.draggable = true;
        ww.innerHTML = `
            <div class="flex justify-between items-center mb-3">
                <h3 class="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest">
                    <i class="fa-solid fa-cloud-sun text-[var(--accent)] mr-1"></i> Weather
                </h3>
                <button onclick="_p9WeatherRefreshWidget()" class="text-[var(--text-muted)] hover:text-[var(--text-main)] transition text-xs" title="Refresh">
                    <i class="fa-solid fa-rotate-right" style="font-size:.7rem;"></i>
                </button>
            </div>
            <div id="weather-inner" style="flex:1;"></div>
        `;
        grid.appendChild(ww);
        _renderWeatherWidget(ww.querySelector('#weather-inner'));
    }

    /* Quote widget */
    if (!document.getElementById('widget-quote')) {
        const qw = document.createElement('div');
        qw.className = 'col-span-1 min-card p-5 flex flex-col widget-item';
        qw.id = 'widget-quote'; qw.draggable = true;
        qw.innerHTML = `
            <div class="flex justify-between items-center mb-3">
                <h3 class="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest">
                    <i class="fa-solid fa-quote-left text-[var(--accent)] mr-1"></i> Quote
                </h3>
                <button class="quote-refresh" onclick="_p9QuoteRefresh(this)" title="New quote">
                    <i class="fa-solid fa-rotate-right"></i>
                </button>
            </div>
            <div class="quote-inner" style="flex:1;"></div>
        `;
        grid.appendChild(qw);
        _renderQuoteWidget(qw.querySelector('.quote-inner'));
    }

    /* Study habits widget */
    if (!document.getElementById('widget-habits')) {
        const hw = document.createElement('div');
        hw.className = 'col-span-1 min-card p-5 flex flex-col widget-item';
        hw.id = 'widget-habits'; hw.draggable = true;
        hw.innerHTML = `
            <div class="flex justify-between items-center mb-2">
                <h3 class="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest">
                    <i class="fa-solid fa-fire text-orange-400 mr-1"></i> Study Habits
                </h3>
            </div>
            <div class="habit-inner" style="flex:1;"></div>
        `;
        grid.appendChild(hw);
        _updateHabitWidget(hw.querySelector('.habit-inner'));
    }

    /* Patch widget visibility */
    const p9Widgets = _lsGet('p9_widget_vis', { weather: true, quote: true, habits: true });
    ['weather', 'quote', 'habits'].forEach(name => {
        const el = document.getElementById('widget-' + name);
        if (el) el.classList.toggle('widget-hidden', p9Widgets[name] === false);
    });
}

window._p9WeatherRefreshWidget = function() {
    _weatherCacheTime = 0;
    _lsSet('p9_weather_cache', null);
    const inner = document.getElementById('weather-inner');
    if (inner) _renderWeatherWidget(inner);
    window._p9RenderWeather = function(inner){ _renderWeatherWidget(inner); };
};

/* ================================================================
   SECTION 6 — WIDGET MANAGER PATCH (add new widgets to modal)
   ================================================================ */
function _patchWidgetManager() {
    const modal = document.getElementById('modal-widgets');
    if (!modal) return;
    const list = modal.querySelector('.space-y-2');
    if (!list) return;
    const p9Widgets = _lsGet('p9_widget_vis', { weather: true, quote: true, habits: true });
    const newWidgets = [
        { id: 'weather', label: 'Weather',          icon:'<i class="fa-solid fa-cloud-sun"></i>' },
        { id: 'quote',   label: 'Quote of the Day', icon:'<i class="fa-solid fa-comment"></i>' },
        { id: 'habits',  label: 'Study Habits',     icon:'<i class="fa-solid fa-fire"></i>' },
    ];
    newWidgets.forEach(w => {
        if (document.getElementById('wv-' + w.id)) return;
        const row = document.createElement('div');
        row.className = 'flex items-center justify-between p-3 bg-[var(--glass-panel)] rounded-xl';
        row.innerHTML = `
            <div class="flex items-center gap-3">
                <input type="checkbox" id="wv-${w.id}" ${p9Widgets[w.id] !== false ? 'checked' : ''}
                       class="w-4 h-4"
                       onchange="_p9SetWidgetVis('${w.id}', this.checked)">
                <label class="text-sm" for="wv-${w.id}">${w.icon} ${w.label}</label>
            </div>`;
        list.appendChild(row);
    });
}

window._p9SetWidgetVis = function(name, vis) {
    const cfg = _lsGet('p9_widget_vis', { weather: true, quote: true, habits: true });
    cfg[name] = vis;
    _lsSet('p9_widget_vis', cfg);
    const el = document.getElementById('widget-' + name);
    if (el) el.classList.toggle('widget-hidden', !vis);
};

/* ================================================================
   SECTION 7 — FORMULA LIBRARY OVERLAY
   ================================================================ */
function _injectFormulaLibraryBtn() {
    const topbar = document.querySelector('#view-formulas .formula-topbar > div');
    if (!topbar || document.getElementById('p9-library-btn')) return;
    const btn = document.createElement('button');
    btn.id = 'p9-library-btn';
    btn.innerHTML = '<i class="fa-solid fa-book-open-reader"></i> Browse Library';
    btn.onclick = () => _openFormulaLibrary();
    topbar.insertBefore(btn, topbar.firstChild);
}

function _buildFormulaLibraryOverlay() {
    if (document.getElementById('p9-formula-library')) return;
    const el = document.createElement('div');
    el.id = 'p9-formula-library';
    const subjects = ['All', 'Math', 'Physics', 'Chemistry', 'Biology', 'Economics'];
    el.innerHTML = `
        <div class="p9-fl-header">
            <button class="p9-fl-close" onclick="_closeFormulaLibrary()"><i class="ph-bold ph-x"></i></button>
            <h2>Formula <span>Library</span></h2>
            <div class="p9-fl-search">
                <i class="fa-solid fa-magnifying-glass" style="color:var(--text-muted);font-size:.78rem;"></i>
                <input type="text" id="p9-fl-search-input" placeholder="Search 120+ formulas…"
                       oninput="_p9FlSearch(this.value)">
            </div>
        </div>
        <div class="p9-fl-body">
            <div class="p9-fl-subjects" id="p9-fl-subjects">
                ${subjects.map((s, i) => {
                    const meta = s === 'All' ? { color:'#6b7280', icon:'fa-border-all' } : (_flMeta(s));
                    const count = s === 'All' ? P9_FL_DB.length : P9_FL_DB.filter(f => f.subject === s).length;
                    return `<button class="p9-fl-subj-btn ${i===0?'active':''}" 
                                    data-subj="${s}" onclick="_p9FlSetSubj('${s}')">
                        <i class="fa-solid ${meta.icon}" style="color:${meta.color}"></i>
                        <span>${s}</span>
                        <span class="p9-fl-count">${count}</span>
                    </button>`;
                }).join('')}
            </div>
            <div class="p9-fl-list" id="p9-fl-list"></div>
        </div>
    `;
    document.body.appendChild(el);
    _p9FlRender('All', '');
}

let _flActiveSubj = 'All', _flSearch = '';

window._p9FlSetSubj = function(subj) {
    _flActiveSubj = subj;
    document.querySelectorAll('.p9-fl-subj-btn').forEach(b => b.classList.toggle('active', b.dataset.subj === subj));
    _p9FlRender(subj, _flSearch);
};
window._p9FlSearch = function(q) {
    _flSearch = q;
    _p9FlRender(_flActiveSubj, q);
};

function _p9FlRender(subj, search) {
    const list = document.getElementById('p9-fl-list');
    if (!list) return;
    let items = [...P9_FL_DB];
    if (subj !== 'All') items = items.filter(f => f.subject === subj);
    if (search) {
        const q = search.toLowerCase();
        items = items.filter(f =>
            f.name.toLowerCase().includes(q) ||
            f.formula.toLowerCase().includes(q) ||
            f.desc.toLowerCase().includes(q) ||
            f.category.toLowerCase().includes(q)
        );
    }
    if (!items.length) {
        list.innerHTML = `<div class="p9-fl-empty"><i class="fa-solid fa-magnifying-glass"></i><p>No formulas match your search.</p></div>`;
        return;
    }
    const addedIds = new Set((_dbGet('os_formulas', []) || []).map(f => f._libId).filter(Boolean));
    const meta = {};
    items.forEach(f => { if (!meta[f.subject]) meta[f.subject] = _flMeta(f.subject); });
    list.innerHTML = items.map(f => {
        const m = meta[f.subject];
        const added = addedIds.has(f.id);
        return `<div class="p9-fl-card">
            <div class="p9-fl-card-name">${_esc(f.name)}</div>
            <div class="p9-fl-card-formula">${_esc(f.formula)}</div>
            <div class="p9-fl-card-desc">${_esc(f.desc)}</div>
            <div class="p9-fl-card-footer">
                <span class="p9-fl-subj-tag" style="background:${m.color}22;color:${m.color}">${_esc(f.subject)} · ${_esc(f.category)}</span>
                <button class="p9-fl-add-btn ${added?'added':''}" 
                        id="p9-fl-add-${f.id}"
                        onclick="_p9FlAdd('${f.id}')"
                        ${added?'disabled':''}>
                    ${added ? '✓ Added' : '+ Add to My Formulas'}
                </button>
            </div>
        </div>`;
    }).join('');
}

window._p9FlAdd = function(libId) {
    const f = P9_FL_DB.find(x => x.id === libId);
    if (!f) return;
    const items = _dbGet('os_formulas', []);
    if (items.some(x => x._libId === libId)) { _toast('Already in your formulas!'); return; }
    const newF = {
        id: _p9id(),
        title: f.name,
        formula: f.formula,
        note: f.desc,
        subject: f.subject,
        _libId: libId,
        createdAt: Date.now()
    };
    items.push(newF);
    _dbSet('os_formulas', items);
    // Update button
    const btn = document.getElementById('p9-fl-add-' + libId);
    if (btn) { btn.textContent = '✓ Added'; btn.classList.add('added'); btn.disabled = true; }
    // Re-render formula tab if visible
    if (typeof window.renderFormulas === 'function') window.renderFormulas();
    if (typeof window.renderFormulaSubjectBar === 'function') window.renderFormulaSubjectBar();
    _toast('✓ Formula added to your sheets!');
};

function _openFormulaLibrary() {
    _buildFormulaLibraryOverlay();
    requestAnimationFrame(() => {
        document.getElementById('p9-formula-library').classList.add('open');
    });
}
window._closeFormulaLibrary = function() {
    const el = document.getElementById('p9-formula-library');
    if (el) el.classList.remove('open');
};

/* ================================================================
   SECTION 8 — FULLSCREEN SETTINGS
   ================================================================ */
function _buildSettingsUI() {
    if (document.getElementById('p9-settings')) return;
    const el = document.createElement('div');
    el.id = 'p9-settings';
    el.innerHTML = `
        <button id="p9-settings-close" onclick="_p9CloseSettings()" title="Close">
            <i class="ph-bold ph-x"></i>
        </button>

        <!-- Sidebar -->
        <div id="p9-settings-sidebar">
            <div id="p9-settings-logo">
                <div class="p9-logo-icon"><i class="ph-bold ph-student"></i></div>
                <div><div class="p9-logo-name">StudentOS</div><div class="p9-logo-sub">Settings</div></div>
            </div>

            <div class="p9-s-section-label">Settings</div>
            <button class="p9-s-nav-btn active" data-page="profile" onclick="_p9SwitchPage('profile')">
                <i class="fa-solid fa-user"></i><span class="p9-nav-label">Profile</span>
            </button>
            <button class="p9-s-nav-btn" data-page="appearance" onclick="_p9SwitchPage('appearance')">
                <i class="fa-solid fa-palette"></i><span class="p9-nav-label">Appearance</span>
            </button>
            <button class="p9-s-nav-btn" data-page="timer" onclick="_p9SwitchPage('timer')">
                <i class="fa-solid fa-stopwatch"></i><span class="p9-nav-label">Focus & Timer</span>
            </button>
            <button class="p9-s-nav-btn" data-page="notifications" onclick="_p9SwitchPage('notifications')">
                <i class="fa-solid fa-bell"></i><span class="p9-nav-label">Notifications</span>
            </button>

            <div class="p9-s-section-label">Tools</div>
            <button class="p9-s-nav-btn" data-page="data" onclick="_p9SwitchPage('data')">
                <i class="fa-solid fa-database"></i><span class="p9-nav-label">Data & Sync</span>
            </button>
            <button class="p9-s-nav-btn" data-page="shortcuts" onclick="_p9SwitchPage('shortcuts')">
                <i class="fa-solid fa-keyboard"></i><span class="p9-nav-label">Shortcuts</span>
            </button>

            <div class="p9-s-section-label">More</div>
            <button class="p9-s-nav-btn" data-page="feedback" onclick="_p9SwitchPage('feedback')">
                <i class="fa-solid fa-comment-dots"></i><span class="p9-nav-label">Feedback</span>
            </button>
            <button class="p9-s-nav-btn" data-page="about" onclick="_p9SwitchPage('about')">
                <i class="fa-solid fa-circle-info"></i><span class="p9-nav-label">About</span>
            </button>

            <div class="p9-sidebar-signout">
                <button class="p9-s-nav-btn" onclick="if(typeof logOut==='function')logOut()" style="color:#f87171;">
                    <i class="ph-bold ph-sign-out"></i><span class="p9-nav-label">Sign Out</span>
                </button>
            </div>
        </div>

        <!-- Content -->
        <div id="p9-settings-content">

            <!-- ── PROFILE ── -->
            <div class="p9-s-page active" id="p9-page-profile">
                <div class="p9-page-title">My <span>Profile</span></div>
                <div class="p9-section">
                    <div class="p9-section-title">Identity</div>
                    <div class="p9-row">
                        <div><div class="p9-row-lbl">Student Name</div></div>
                        <input id="p9-name-input" type="text" class="p9-input" placeholder="Your name"
                               style="width:160px;text-align:right;"
                               oninput="if(typeof setStudentName==='function')setStudentName(this.value)">
                    </div>
                    <div class="p9-row">
                        <div><div class="p9-row-lbl">Profile Picture</div><div class="p9-row-sub">Avatar shown on forum posts</div></div>
                        <button class="p9-btn p9-btn-ghost" onclick="_p9CloseSettings();setTimeout(()=>{if(typeof openModal==='function')openModal('modal-profile')},200)">Edit →</button>
                    </div>
                    <div class="p9-row">
                        <div><div class="p9-row-lbl">Language</div></div>
                        <select id="p9-lang-select" class="p9-select" onchange="if(typeof setLanguage==='function')setLanguage(this.value)">
                            <option value="en">English</option>
                            <option value="nl">Nederlands</option>
                        </select>
                    </div>
                </div>
            </div>

            <!-- ── APPEARANCE ── -->
            <div class="p9-s-page" id="p9-page-appearance">
                <div class="p9-page-title">App <span>Appearance</span></div>
                <div class="p9-section">
                    <div class="p9-section-title">Theme</div>
                    <div class="p9-row">
                        <div><div class="p9-row-lbl">Light Mode</div><div class="p9-row-sub">Toggle between dark and light</div></div>
                        <div id="p9-theme-toggle" class="p9-toggle" onclick="_p9ToggleTheme()" title="Toggle theme"></div>
                    </div>
                    <div class="p9-row">
                        <div><div class="p9-row-lbl">Follow System Theme</div><div class="p9-row-sub">Auto-switch based on OS preference</div></div>
                        <div id="p9-sys-theme-toggle" class="p9-toggle" onclick="_p9ToggleSysTheme()"></div>
                    </div>
                </div>
                <div class="p9-section">
                    <div class="p9-section-title">Colors</div>
                    <div class="p9-row">
                        <div><div class="p9-row-lbl">Accent Color</div><div class="p9-row-sub">Main highlight color across the app</div></div>
                    </div>
                    <div class="p9-accent-grid" style="padding-bottom:14px;">
                        ${[['#3b82f6','Blue'],['#ef4444','Red'],['#10b981','Emerald'],['#8b5cf6','Violet'],['#f59e0b','Amber'],['#ec4899','Pink'],['#14b8a6','Teal'],['#f97316','Orange'],['#06b6d4','Cyan']].map(([c,n]) =>
                            `<div class="p9-accent-swatch" style="background:${c}" title="${n}" onclick="if(typeof setAccent==='function')setAccent('${c}');_p9RefreshAccentSwatches('${c}')"></div>`
                        ).join('')}
                        <input type="color" title="Custom color"
                               onchange="if(typeof setAccent==='function')setAccent(this.value);_p9RefreshAccentSwatches(this.value)"
                               style="width:30px;height:30px;border-radius:50%;padding:0;border:2px solid rgba(255,255,255,.2);cursor:pointer;background:none;">
                    </div>
                    <div class="p9-row">
                        <div><div class="p9-row-lbl">Clock Color</div><div class="p9-row-sub">Color of the dashboard clock</div></div>
                        <input type="color" id="p9-clock-color" value="#ffffff"
                               onchange="if(typeof setClockColor==='function')setClockColor(this.value)"
                               style="width:32px;height:32px;border-radius:50%;padding:0;border:2px solid rgba(255,255,255,.15);cursor:pointer;">
                    </div>
                    <div class="p9-row">
                        <div><div class="p9-row-lbl">Background Tint</div><div class="p9-row-sub">Ambient glow color in the background</div></div>
                        <input type="color" id="p9-bg-color"
                               onchange="if(typeof setBg==='function')setBg(this.value)"
                               style="width:32px;height:32px;border-radius:50%;padding:0;border:2px solid rgba(255,255,255,.15);cursor:pointer;">
                    </div>
                </div>
                <div class="p9-section">
                    <div class="p9-section-title">Typography & Layout</div>
                    <div class="p9-row">
                        <div><div class="p9-row-lbl">Font Scale</div><div class="p9-row-sub">Adjusts text size across the app</div></div>
                        <div class="p9-font-btns">
                            <button class="p9-font-btn" onclick="if(typeof setFontScale==='function')setFontScale(.85);_p9RefreshFontBtns(.85)">S</button>
                            <button class="p9-font-btn active" onclick="if(typeof setFontScale==='function')setFontScale(1);_p9RefreshFontBtns(1)">M</button>
                            <button class="p9-font-btn" onclick="if(typeof setFontScale==='function')setFontScale(1.12);_p9RefreshFontBtns(1.12)">L</button>
                        </div>
                    </div>
                    <div class="p9-row">
                        <div><div class="p9-row-lbl">Show Seconds on Clock</div><div class="p9-row-sub">Display seconds in dashboard clock</div></div>
                        <div id="p9-secs-toggle" class="p9-toggle" onclick="_p9ToggleSeconds()"></div>
                    </div>
                    <div class="p9-row">
                        <div><div class="p9-row-lbl">Compact Widget Mode</div><div class="p9-row-sub">Denser, smaller widget layout</div></div>
                        <div id="p9-compact-toggle" class="p9-toggle" onclick="_p9ToggleCompact()"></div>
                    </div>
                </div>
            </div>

            <!-- ── FOCUS TIMER ── -->
            <div class="p9-s-page" id="p9-page-timer">
                <div class="p9-page-title">Focus <span>& Timer</span></div>
                <div class="p9-section">
                    <div class="p9-section-title">Pomodoro Settings</div>
                    <div class="p9-row">
                        <div><div class="p9-row-lbl">Focus Duration</div><div class="p9-row-sub">Minutes per focus session</div></div>
                        <input type="number" id="p9-pomo-focus" class="p9-input p9-num-input" value="25" min="1" max="120"
                               onchange="if(typeof setCustomPomodoro==='function')setCustomPomodoro(this.value)">
                    </div>
                    <div class="p9-row">
                        <div><div class="p9-row-lbl">Short Break</div><div class="p9-row-sub">Minutes for short breaks</div></div>
                        <input type="number" id="p9-pomo-short" class="p9-input p9-num-input" value="5" min="1" max="30"
                               onchange="_p9SetPomoTime('short', this.value)">
                    </div>
                    <div class="p9-row">
                        <div><div class="p9-row-lbl">Long Break</div><div class="p9-row-sub">Minutes for long breaks</div></div>
                        <input type="number" id="p9-pomo-long" class="p9-input p9-num-input" value="15" min="1" max="60"
                               onchange="_p9SetPomoTime('long', this.value)">
                    </div>
                    <div class="p9-row">
                        <div><div class="p9-row-lbl">Sessions Before Long Break</div></div>
                        <input type="number" id="p9-pomo-sessions" class="p9-input p9-num-input" value="4" min="1" max="10"
                               onchange="_lsSet('p9_pomo_sessions', parseInt(this.value))">
                    </div>
                </div>
                <div class="p9-section">
                    <div class="p9-section-title">Behaviour</div>
                    <div class="p9-row">
                        <div><div class="p9-row-lbl">Timer Sound</div><div class="p9-row-sub">Play a sound when session ends</div></div>
                        <div id="p9-timer-sound-toggle" class="p9-toggle on" onclick="_p9ToggleTimerSound()"></div>
                    </div>
                    <div class="p9-row">
                        <div><div class="p9-row-lbl">Auto-start Breaks</div><div class="p9-row-sub">Automatically start the break timer</div></div>
                        <div id="p9-autobreak-toggle" class="p9-toggle" onclick="_p9ToggleAutoBreak()"></div>
                    </div>
                    <div class="p9-row">
                        <div><div class="p9-row-lbl">Daily Study Goal</div><div class="p9-row-sub">Target focus sessions per day</div></div>
                        <input type="number" id="p9-daily-goal" class="p9-input p9-num-input" value="4" min="1" max="20"
                               onchange="_lsSet('p9_daily_goal', parseInt(this.value))">
                    </div>
                </div>
            </div>

            <!-- ── NOTIFICATIONS ── -->
            <div class="p9-s-page" id="p9-page-notifications">
                <div class="p9-page-title">Notifications</div>
                <div class="p9-section">
                    <div class="p9-section-title">Permissions</div>
                    <div class="p9-row">
                        <div><div class="p9-row-lbl">Calendar Event Reminders</div><div class="p9-row-sub">Notify before upcoming events</div></div>
                        <button class="p9-btn p9-btn-ghost" onclick="if(typeof requestCalNotifications==='function')requestCalNotifications()">Enable</button>
                    </div>
                    <div class="p9-row">
                        <div><div class="p9-row-lbl">Task Due Reminders</div><div class="p9-row-sub">Alerts for tasks due today</div></div>
                        <button class="p9-btn p9-btn-ghost" onclick="if(typeof requestTaskNotifications==='function')requestTaskNotifications()">Enable</button>
                    </div>
                </div>
                <div class="p9-section">
                    <div class="p9-section-title">Preferences</div>
                    <div class="p9-row">
                        <div><div class="p9-row-lbl">Exam Warnings (days before)</div><div class="p9-row-sub">Alert when exam is this many days away</div></div>
                        <input type="number" id="p9-exam-warn" class="p9-input p9-num-input" value="14" min="1" max="60"
                               onchange="_lsSet('p9_exam_warn_days', parseInt(this.value))">
                    </div>
                </div>
            </div>

            <!-- ── DATA ── -->
            <div class="p9-s-page" id="p9-page-data">
                <div class="p9-page-title">Data <span>& Sync</span></div>
                <div class="p9-section">
                    <div class="p9-section-title">Import / Export</div>
                    <div class="p9-row">
                        <div><div class="p9-row-lbl">Export All Data</div><div class="p9-row-sub">Download a JSON backup of everything</div></div>
                        <button class="p9-btn p9-btn-ghost" onclick="if(typeof exportAllData==='function')exportAllData()">Export JSON</button>
                    </div>
                    <div class="p9-row">
                        <div><div class="p9-row-lbl">Import Data</div><div class="p9-row-sub">Restore from a JSON backup</div></div>
                        <button class="p9-btn p9-btn-ghost" onclick="document.getElementById('import-all-input').click()">Import JSON</button>
                    </div>
                </div>
                <div class="p9-section">
                    <div class="p9-section-title">Danger Zone</div>
                    <div class="p9-row">
                        <div><div class="p9-row-lbl" style="color:#f87171;">Reset All Data</div><div class="p9-row-sub">Permanently delete all your data</div></div>
                        <button class="p9-btn p9-btn-danger" onclick="if(typeof resetAllData==='function')resetAllData()">Reset</button>
                    </div>
                </div>
                <div style="padding:14px 0 4px;" id="p9-grade-scale-section">
                    <div class="p9-section">
                        <div class="p9-section-title">Academic</div>
                        <div class="p9-row">
                            <div><div class="p9-row-lbl">Grade Scale</div><div class="p9-row-sub">How grades are displayed</div></div>
                            <select class="p9-select" id="p9-grade-scale"
                                    onchange="_lsSet('p9_grade_scale',this.value)">
                                <option value="pct">Percentage (0–100%)</option>
                                <option value="ten">Out of 10</option>
                                <option value="twenty">Out of 20</option>
                                <option value="letter">Letter (A–F)</option>
                            </select>
                        </div>
                        <div class="p9-row">
                            <div><div class="p9-row-lbl">Week Starts On</div></div>
                            <select class="p9-select" id="p9-week-start"
                                    onchange="_lsSet('p9_week_start',this.value)">
                                <option value="mon">Monday</option>
                                <option value="sun">Sunday</option>
                            </select>
                        </div>
                    </div>
                </div>
            </div>

            <!-- ── SHORTCUTS ── -->
            <div class="p9-s-page" id="p9-page-shortcuts">
                <div class="p9-page-title">Keyboard <span>Shortcuts</span></div>
                <div class="p9-section">
                    <div class="p9-section-title">Navigation</div>
                    ${[
                        ['Alt + 1–9', 'Switch to tab by number'],
                        ['Alt + T', 'New Task'],
                        ['Alt + N', 'New Note'],
                        ['Esc', 'Close modal / dialog'],
                    ].map(([k,v]) => `
                        <div class="p9-row">
                            <div class="p9-row-lbl">${v}</div>
                            <span class="p9-kbd">${k}</span>
                        </div>`).join('')}
                </div>
                <div class="p9-section">
                    <div class="p9-section-title">Study Cards</div>
                    ${[
                        ['Space', 'Flip flashcard'],
                        ['← Arrow', 'Mark as hard / go back'],
                        ['→ Arrow', 'Mark as easy / go forward'],
                    ].map(([k,v]) => `
                        <div class="p9-row">
                            <div class="p9-row-lbl">${v}</div>
                            <span class="p9-kbd">${k}</span>
                        </div>`).join('')}
                </div>
                <div class="p9-section">
                    <div class="p9-section-title">Notes Editor</div>
                    ${[
                        ['Tab', 'Indent bullet point'],
                        ['Shift + Tab', 'Outdent bullet point'],
                        ['Ctrl + Enter', 'Submit post/reply in forum'],
                    ].map(([k,v]) => `
                        <div class="p9-row">
                            <div class="p9-row-lbl">${v}</div>
                            <span class="p9-kbd">${k}</span>
                        </div>`).join('')}
                </div>
            </div>

            <!-- ── FEEDBACK ── -->
            <div class="p9-s-page" id="p9-page-feedback">
                <div class="p9-page-title">Send <span>Feedback</span></div>
                <div class="p9-section" style="padding-bottom:16px;">
                    <div class="p9-section-title">Your Feedback</div>
                    <div class="p9-row" style="flex-direction:column;align-items:flex-start;gap:8px;">
                        <div class="p9-row-lbl">Feedback Type</div>
                        <select class="p9-select" id="p9-fb-type" style="width:100%;">
                            <option value="general">General Feedback</option>
                            <option value="bug">Bug Report</option>
                            <option value="feature">Feature Request</option>
                            <option value="praise">Compliment / Praise</option>
                        </select>
                    </div>
                    <div class="p9-row" style="flex-direction:column;align-items:flex-start;gap:8px;">
                        <div class="p9-row-lbl">Your Message</div>
                        <textarea class="p9-textarea" id="p9-fb-text" placeholder="Tell us anything — bugs, ideas, compliments… we read every message!"></textarea>
                    </div>
                    <div style="display:flex;gap:10px;padding:12px 0 4px;align-items:center;flex-wrap:wrap;">
                        <button class="p9-btn p9-btn-primary" onclick="_p9SubmitFeedback()">
                            <i class="fa-solid fa-paper-plane" style="margin-right:6px;"></i>Send Feedback
                        </button>
                        <div id="p9-feedback-status"></div>
                    </div>
                </div>
                <div style="font-size:.75rem;color:var(--text-muted);line-height:1.6;padding:0 2px;">
                    Your feedback is sent to <strong style="color:var(--accent);">lars.dehairs@gmail.com</strong> and logged securely.
                    We aim to respond within a few days. Thank you for helping improve StudentOS!
                </div>
            </div>

            <!-- ── ABOUT ── -->
            <div class="p9-s-page" id="p9-page-about">
                <div class="p9-page-title">About <span>StudentOS</span></div>
                <div class="p9-about-card">
                    <div class="p9-about-icon"><i class="ph-bold ph-student"></i></div>
                    <div>
                        <div class="p9-about-appname">StudentOS</div>
                        <div class="p9-about-version">Version 9.0 · settings-search-widgets.js</div>
                        <div class="p9-about-desc">Your all-in-one student workspace <i class="fa-solid fa-graduation-cap"></i></div>
                    </div>
                </div>
                <div class="p9-stat-grid">
                    <div class="p9-stat-card"><div class="p9-stat-val">50+</div><div class="p9-stat-lbl">Active Users</div></div>
                    <div class="p9-stat-card"><div class="p9-stat-val">9</div><div class="p9-stat-lbl">Patch Updates</div></div>
                    <div class="p9-stat-card"><div class="p9-stat-val">120+</div><div class="p9-stat-lbl">Built-in Formulas</div></div>
                </div>
                <div class="p9-section">
                    <div class="p9-section-title">Developer</div>
                    <div class="p9-row">
                        <div class="p9-row-lbl">Contact</div>
                        <a href="mailto:lars.dehairs@gmail.com" style="color:var(--accent);font-size:.85rem;">lars.dehairs@gmail.com</a>
                    </div>
                    <div class="p9-row">
                        <div class="p9-row-lbl">Made with <i class="fa-solid fa-heart"></i> for students</div>
                        <span style="font-size:.8rem;color:var(--text-muted);">Happy studying!</span>
                    </div>
                </div>
                <div class="p9-section">
                    <div class="p9-section-title">Features</div>
                    ${['Tasks & Calendar', 'Study Cards (Flashcards)', 'Notes with Rich Editing', 'Whiteboard & Mind Map', 'Forum (50+ users!)', 'Formula Sheets + Library', 'Grades Tracker', 'Focus Timer (Pomodoro)', 'Music Player', 'Weather Widget', 'Offline Support', 'Firebase Sync'].map(f =>
                        `<div class="p9-row" style="padding:8px 0;">
                            <div style="font-size:.82rem;"><i class="fa-solid fa-check" style="color:#22c55e;margin-right:8px;"></i>${f}</div>
                        </div>`
                    ).join('')}
                </div>
            </div>

        </div><!-- end #p9-settings-content -->
    `;
    document.body.appendChild(el);
    _p9SyncSettingsValues();
}

/* Sync current values into settings UI */
function _p9SyncSettingsValues() {
    try {
        // Name
        const ni = document.getElementById('p9-name-input');
        if (ni) { const n = document.getElementById('student-name-input'); if (n) ni.value = n.value; }
        // Language
        const li = document.getElementById('p9-lang-select');
        if (li) { const l = document.getElementById('lang-select'); if (l) li.value = l.value; }
        // Theme
        const isLight = document.documentElement.hasAttribute('data-theme');
        const tt = document.getElementById('p9-theme-toggle');
        if (tt) tt.classList.toggle('on', isLight);
        // System theme
        const sysTheme = _lsGet('p9_sys_theme', false);
        const st = document.getElementById('p9-sys-theme-toggle');
        if (st) st.classList.toggle('on', sysTheme);
        // Clock color
        const cp = document.getElementById('p9-clock-color');
        if (cp) { const c = document.getElementById('clock-color-picker'); if (c) cp.value = c.value; }
        // Pomo focus
        const pf = document.getElementById('p9-pomo-focus');
        if (pf) { const o = document.getElementById('custom-pomodoro'); if (o) pf.value = o.value; }
        // Pomo short/long
        const pomTimes = _lsGet('os_pomo_times', { short: 5, long: 15 });
        const ps = document.getElementById('p9-pomo-short'); if (ps) ps.value = pomTimes.short || 5;
        const pl = document.getElementById('p9-pomo-long');  if (pl) pl.value = pomTimes.long  || 15;
        // Timer sound
        const tsd = document.getElementById('timer-sound-dot');
        const ts  = document.getElementById('p9-timer-sound-toggle');
        if (ts && tsd) ts.classList.toggle('on', tsd.style.transform !== '');
        // Show seconds
        const showSecs = _lsGet('p9_show_seconds', false);
        const ssToggle = document.getElementById('p9-secs-toggle');
        if (ssToggle) ssToggle.classList.toggle('on', showSecs);
        // Compact
        const compact = _lsGet('p9_compact', false);
        const ct = document.getElementById('p9-compact-toggle');
        if (ct) ct.classList.toggle('on', compact);
        // Grade scale
        const gs = document.getElementById('p9-grade-scale');
        if (gs) gs.value = _lsGet('p9_grade_scale', 'pct');
        // Week start
        const ws = document.getElementById('p9-week-start');
        if (ws) ws.value = _lsGet('p9_week_start', 'mon');
        // Exam warn
        const ew = document.getElementById('p9-exam-warn');
        if (ew) ew.value = _lsGet('p9_exam_warn_days', 14);
        // Daily goal
        const dg = document.getElementById('p9-daily-goal');
        if (dg) dg.value = _lsGet('p9_daily_goal', 4);
        // Pomo sessions
        const ps2 = document.getElementById('p9-pomo-sessions');
        if (ps2) ps2.value = _lsGet('p9_pomo_sessions', 4);
        // Autobreak
        const ab = document.getElementById('p9-autobreak-toggle');
        if (ab) {
            const origAB = typeof window.pomodoroAutoBreak !== 'undefined' ? window.pomodoroAutoBreak : _lsGet('os_pomo_autobreak', false);
            ab.classList.toggle('on', origAB);
        }
        // Accent swatches highlight
        const currentAccent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
        if (currentAccent) _p9RefreshAccentSwatches(currentAccent);
        // Font scale
        const currentFs = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--font-scale') || 1);
        _p9RefreshFontBtns(currentFs);
    } catch {}
}

window._p9SwitchPage = function(page) {
    document.querySelectorAll('.p9-s-page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.p9-s-nav-btn').forEach(b => b.classList.toggle('active', b.dataset.page === page));
    const p = document.getElementById('p9-page-' + page);
    if (p) p.classList.add('active');
};

window._p9RefreshAccentSwatches = function(color) {
    document.querySelectorAll('.p9-accent-swatch').forEach(s => {
        const c = s.style.background.replace(/\s/g, '').toLowerCase();
        s.classList.toggle('active', c === color.replace(/\s/g,'').toLowerCase());
    });
};

window._p9RefreshFontBtns = function(scale) {
    document.querySelectorAll('.p9-font-btn').forEach(b => {
        const map = { S: .85, M: 1, L: 1.12 };
        b.classList.toggle('active', Math.abs(map[b.textContent] - scale) < 0.01);
    });
};

window._p9ToggleTheme = function() {
    if (typeof toggleTheme === 'function') toggleTheme();
    const isLight = document.documentElement.hasAttribute('data-theme');
    const tt = document.getElementById('p9-theme-toggle');
    if (tt) tt.classList.toggle('on', isLight);
};

window._p9ToggleSysTheme = function() {
    const cur = _lsGet('p9_sys_theme', false);
    const next = !cur;
    _lsSet('p9_sys_theme', next);
    const st = document.getElementById('p9-sys-theme-toggle');
    if (st) st.classList.toggle('on', next);
    if (next) _applySystemTheme();
};

function _applySystemTheme() {
    if (!_lsGet('p9_sys_theme', false)) return;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const want = prefersDark ? 'dark' : 'light';
    const current = document.documentElement.hasAttribute('data-theme') ? 'light' : 'dark';
    if (want !== current && typeof toggleTheme === 'function') toggleTheme();
}

window._p9ToggleSeconds = function() {
    const cur = _lsGet('p9_show_seconds', false);
    _lsSet('p9_show_seconds', !cur);
    const t = document.getElementById('p9-secs-toggle');
    if (t) t.classList.toggle('on', !cur);
};

window._p9ToggleCompact = function() {
    const cur = _lsGet('p9_compact', false);
    _lsSet('p9_compact', !cur);
    const t = document.getElementById('p9-compact-toggle');
    if (t) t.classList.toggle('on', !cur);
    document.body.classList.toggle('p9-compact', !cur);
};

window._p9ToggleTimerSound = function() {
    if (typeof toggleTimerSound === 'function') toggleTimerSound();
    const tsd = document.getElementById('timer-sound-dot');
    const ts  = document.getElementById('p9-timer-sound-toggle');
    if (ts && tsd) setTimeout(() => ts.classList.toggle('on', tsd.style.transform !== ''), 50);
};

window._p9ToggleAutoBreak = function() {
    if (window.pomodoroAutoBreak !== undefined) {
        window.pomodoroAutoBreak = !window.pomodoroAutoBreak;
        _dbSet('os_pomo_autobreak', window.pomodoroAutoBreak);
    }
    const ab = document.getElementById('p9-autobreak-toggle');
    if (ab) ab.classList.toggle('on');
};

window._p9SetPomoTime = function(type, val) {
    const times = _lsGet('os_pomo_times', { focus: 25, short: 5, long: 15 });
    times[type] = parseInt(val) || times[type];
    _lsSet('os_pomo_times', times);
    _dbSet('os_pomo_times', times);
};

/* Open / close */
function _p9OpenSettings() {
    _buildSettingsUI();
    _p9SyncSettingsValues();
    document.body.classList.add('p9-settings-active');
    requestAnimationFrame(() => {
        document.getElementById('p9-settings').classList.add('open');
    });
}
window._p9CloseSettings = function() {
    const el = document.getElementById('p9-settings');
    if (el) el.classList.remove('open');
    document.body.classList.remove('p9-settings-active');
};

/* Override openModal to intercept settings */
function _patchOpenModal() {
    function _tryPatch() {
        if (typeof window.openModal !== 'function') { setTimeout(_tryPatch, 200); return; }
        const _orig = window.openModal;
        window.openModal = function(id) {
            if (id === 'modal-settings') { _p9OpenSettings(); return; }
            _orig(id);
        };
    }
    _tryPatch();
}

/* Escape key to close settings */
document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        const settings = document.getElementById('p9-settings');
        if (settings && settings.classList.contains('open')) { _p9CloseSettings(); return; }
        const fl = document.getElementById('p9-formula-library');
        if (fl && fl.classList.contains('open')) { _closeFormulaLibrary(); return; }
    }
});

/* ================================================================
   SECTION 9 — FEEDBACK SUBMISSION
   ================================================================ */
window._p9SubmitFeedback = async function() {
    const type    = document.getElementById('p9-fb-type')?.value || 'general';
    const text    = document.getElementById('p9-fb-text')?.value?.trim() || '';
    const status  = document.getElementById('p9-feedback-status');
    if (!text) {
        if (status) { status.textContent = 'Please write something first!'; status.className = 'err'; }
        return;
    }
    if (status) { status.textContent = 'Sending…'; status.className = ''; }
    
    // 1. Open mailto as fallback (always works)
    const subject = encodeURIComponent(`StudentOS Feedback: ${type.charAt(0).toUpperCase() + type.slice(1)}`);
    const body    = encodeURIComponent(`Feedback Type: ${type}\n\n${text}\n\n---\nFrom: ${_uName || 'Anonymous user'}\nUser ID: ${_uid || 'not logged in'}`);
    const mailLink = document.createElement('a');
    mailLink.href  = `mailto:lars.dehairs@gmail.com?subject=${subject}&body=${body}`;
    mailLink.style.display = 'none';
    document.body.appendChild(mailLink);
    mailLink.click();
    document.body.removeChild(mailLink);

    // 2. Also save to Firestore if available
    if (_db) {
        try {
            await addDoc(collection(_db, 'feedback'), {
                type, text, uid: _uid || null, name: _uName || 'Anonymous',
                createdAt: serverTimestamp(), version: 'patches9'
            });
        } catch {}
    }

    if (status) { status.textContent = '✓ Feedback sent! Thank you'; status.className = 'ok'; }
    const fb = document.getElementById('p9-fb-text');
    if (fb) fb.value = '';
    setTimeout(() => { if (status) { status.textContent = ''; } }, 6000);
};

/* ================================================================
   SECTION 10 — COMPACT MODE + SECONDS CLOCK
   ================================================================ */
function _applyCompact() {
    if (_lsGet('p9_compact', false)) {
        document.body.classList.add('p9-compact');
    }
}

function _patchClockSeconds() {
    // Patch the clock to show seconds if setting is on
    const _tryPatch = () => {
        const clockEl = document.getElementById('clock-time');
        if (!clockEl) { setTimeout(_tryPatch, 500); return; }
        const _orig_tick = window._p9_clock_hooked;
        if (_orig_tick) return;
        window._p9_clock_hooked = true;
        setInterval(() => {
            if (!_lsGet('p9_show_seconds', false)) return;
            const n = new Date();
            const h = n.getHours(); const m = n.getMinutes(); const s = n.getSeconds();
            const fmt = (x) => String(x).padStart(2, '0');
            const use12 = _lsGet('os_clock_12h', false);
            let display;
            if (use12) {
                const hh = h % 12 || 12;
                const ampm = h < 12 ? 'AM' : 'PM';
                display = `${fmt(hh)}:${fmt(m)}:${fmt(s)} ${ampm}`;
            } else {
                display = `${fmt(h)}:${fmt(m)}:${fmt(s)}`;
            }
            clockEl.textContent = display;
        }, 1000);
    };
    _tryPatch();
}

/* ================================================================
   SECTION 11 — MOBILE NAV BOTTOM PILL (optional enhancement)
   ================================================================ */
function _syncMobileNavActive() {
    // When switchTab fires, keep the mobile nav bottom pill in sync
    function _tryPatch() {
        if (typeof window.switchTab !== 'function') { setTimeout(_tryPatch, 400); return; }
        if (window._p9_switchTabHooked) return;
        window._p9_switchTabHooked = true;
        const _orig = window.switchTab;
        window.switchTab = function(name) {
            _orig(name);
            // Update bottom nav pill active state
            document.querySelectorAll('.mob-npb-btn').forEach(b => {
                b.classList.toggle('active', b.dataset.tab === name);
            });
        };
    }
    _tryPatch();
}

/* ================================================================
   SECTION 12 — SYSTEM THEME LISTENER
   ================================================================ */
function _watchSystemTheme() {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', () => {
        if (_lsGet('p9_sys_theme', false)) _applySystemTheme();
    });
    _applySystemTheme();
}

/* ================================================================
   SECTION 13 — BUG FIXES
   ================================================================ */
function _applyBugFixes() {
    // Fix: Widgets grid needs minimum column span on mobile
    const grid = document.getElementById('widgets-grid');
    if (grid) {
        const mo = new ResizeObserver(entries => {
            for (const entry of entries) {
                if (entry.contentRect.width < 500) {
                    grid.style.gridTemplateColumns = '1fr';
                } else if (entry.contentRect.width < 800) {
                    grid.style.gridTemplateColumns = 'repeat(2, 1fr)';
                } else {
                    grid.style.gridTemplateColumns = '';
                }
            }
        });
        mo.observe(grid);
    }
    
    // Fix: Forum light mode — inject extra CSS for .fpc-meta, fpc-subject-tag
    const extraCSS = document.createElement('style');
    extraCSS.textContent = `
        [data-theme="light"] .fpc-subject-tag { opacity: .9; }
        [data-theme="light"] .fpc-solved-badge { background: rgba(34,197,94,.12) !important; color: #16a34a !important; }
        [data-theme="light"] #forum-new-panel input,
        [data-theme="light"] #forum-new-panel textarea,
        [data-theme="light"] #forum-new-panel select { color: var(--text-main) !important; }
        [data-theme="light"] .forum-input-style { color: var(--text-main) !important; }
        /* Compact mode */
        body.p9-compact .min-card { border-radius: 14px !important; }
        body.p9-compact .widget-item { padding: 12px !important; }
        body.p9-compact .formula-card { padding: 11px !important; }
        /* Settings active - hide gear nav button tooltip etc */
        .p9-settings-active .nav-btn[onclick*="modal-settings"] { color: var(--accent); }
    `;
    document.head.appendChild(extraCSS);

    // Fix: make sure forum-new-body has proper styling for light mode
    setTimeout(() => {
        const forumBody = document.getElementById('forum-new-body');
        if (forumBody) {
            forumBody.style.fontFamily = 'inherit';
        }
    }, 1000);

    // Fix: widget-hidden class
    if (!document.getElementById('p9-widget-hidden-style')) {
        const s = document.createElement('style');
        s.id = 'p9-widget-hidden-style';
        s.textContent = '.widget-hidden { display: none !important; }';
        document.head.appendChild(s);
    }
}

/* ================================================================
   INIT
   ================================================================ */
function _p9Init() {
    _buildSettingsUI();
    _injectFormulaLibraryBtn();
    _injectWidgets();
    _patchWidgetManager();
    _patchOpenModal();
    _applyBugFixes();
    _applyCompact();
    _watchSystemTheme();
    _patchClockSeconds();
    _syncMobileNavActive();

    // Wait for formula view to be visible to inject library btn properly
    const _retryLibBtn = () => {
        if (!document.getElementById('p9-library-btn')) {
            _injectFormulaLibraryBtn();
            setTimeout(_retryLibBtn, 1500);
        }
    };
    setTimeout(_retryLibBtn, 800);
    

}

// Boot when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(_p9Init, 400));
} else {
    setTimeout(_p9Init, 400);
}
})();

(() => {
/* ================================================================
   StudentOS — settings-search-widgets.js
   ================================================================
   CHANGES vs patches9:
   1. Settings → proper sidebar tab (not overlay/fullscreen)
      + Profile picture editing integrated inside settings
   2. Location permission modal before requesting geolocation
   3. Formula subject: dropdown with Math/Physics/Chemistry/
      Biology/Economics/Other (instead of free text)
   4. Formula category pills use subject icons & colors
   5. Delete formula → custom modal (no browser confirm())
   6. Kill KaTeX live preview
   7. Bigger quote widget text
   8. Light mode improvements (supplement early-ui.css)
   9. More settings options

   INSTALL: add after patches9 in index.html
   <link rel="stylesheet" href="early-ui.css">
   <script type="module" src="settings-search-widgets.js"></script>
   ================================================================ */

/* ── helpers ── */
function _p10esc(s){const d=document.createElement('div');d.textContent=s||'';return d.innerHTML;}
function _p10lsGet(k,d){try{const v=localStorage.getItem(k);return v!==null?JSON.parse(v):d;}catch{return d;}}
function _p10lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch{}}
/* inline onchange="..." handlers can only see window, so export the helpers they call */
window._p10lsGet = _p10lsGet; window._p10lsSet = _p10lsSet;
function _p10dbGet(k,d){return(window.DB&&typeof window.DB.get==='function')?window.DB.get(k,d):_p10lsGet(k,d);}
function _p10dbSet(k,v){if(window.DB&&typeof window.DB.set==='function')window.DB.set(k,v);else _p10lsSet(k,v);}
function _p10toast(msg,err=false){
    const t=document.getElementById('sos-toast');if(!t)return;
    t.textContent=msg;t.style.background=err?'#ef4444':'';
    t.classList.add('show');setTimeout(()=>{t.classList.remove('show');t.style.background='';},3400);
}

/* ================================================================
   SECTION 1 — KILL KaTeX PREVIEW
   ================================================================ */
function _p10killKatexPreview(){
    // Hide existing preview if rendered by grades-forum-core.js
    const prev = document.getElementById('formula-math-preview');
    if(prev) prev.style.setProperty('display','none','important');

    // Neutralize the grades-forum-core.js preview installer so it never re-fires
    if(!window._p10_katexKilled){
        window._p10_katexKilled = true;
        // Watch for the preview being (re-)created and hide it
        const obs = new MutationObserver(()=>{
            const p = document.getElementById('formula-math-preview');
            if(p) p.style.setProperty('display','none','important');
        });
        obs.observe(document.body, {childList:true, subtree:true, attributes:true, attributeFilter:['style']});
    }
}

/* ================================================================
   SECTION 2 — LOCATION PERMISSION MODAL
   ================================================================ */
function _p10buildLocationModal(){
    if(document.getElementById('p10-location-modal')) return;
    const el = document.createElement('div');
    el.id = 'p10-location-modal';
    el.innerHTML = `
        <div class="p10-loc-box">
            <div class="p10-loc-icon"><i class="fa-solid fa-location-dot"></i></div>
            <div class="p10-loc-title">Enable Weather Widget</div>
            <div class="p10-loc-desc">
                StudentOS would like to know your <strong>approximate location</strong> to show you
                the current weather and a 4-day forecast right on your dashboard.
            </div>
            <div class="p10-loc-note">
                <i class="fa-solid fa-shield-halved"></i>
                <strong>Your privacy matters.</strong> Your location is only used to fetch weather data
                from <em>Open-Meteo</em> (no API key, no account needed). It is never stored on our
                servers. Results are cached locally for 30 minutes.
            </div>
            <div class="p10-loc-btns">
                <button class="p10-loc-btn-no" onclick="_p10locationDecline()">Not now</button>
                <button class="p10-loc-btn-yes" onclick="_p10locationAllow()">
                    <i class="fa-solid fa-location-crosshairs" style="margin-right:6px;"></i>Allow Location
                </button>
            </div>
        </div>
    `;
    document.body.appendChild(el);
}

window._p10locationAllow = function(){
    _p10lsSet('p10_location_decision', 'allowed');
    const m = document.getElementById('p10-location-modal');
    if(m){ m.classList.remove('show'); setTimeout(()=>m.remove(),300); }
    // Now actually trigger weather fetch
    const inner = document.getElementById('weather-inner');
    if(inner) window._p9RenderWeather?.(inner);
    else if(inner) inner.innerHTML = `<div class="weather-loading"><i class="fa-solid fa-circle-notch w-spin"></i><span>Loading…</span></div>`;
};

window._p10locationDecline = function(){
    _p10lsSet('p10_location_decision', 'declined');
    const m = document.getElementById('p10-location-modal');
    if(m){ m.classList.remove('show'); setTimeout(()=>m.remove(),300); }
    const inner = document.getElementById('weather-inner');
    if(inner) inner.innerHTML = `<div class="weather-error">
        Location not granted. <span onclick="_p10askLocationAgain()">Ask again</span>
    </div>`;
};

window._p10askLocationAgain = function(){
    _p10lsSet('p10_location_decision', null);
    const inner = document.getElementById('weather-inner');
    if(inner) _p10promptLocation(inner);
};

function _p10promptLocation(inner){
    const decision = _p10lsGet('p10_location_decision', null);
    if(decision === 'allowed'){
        // Just render
        if(inner) window._p9RenderWeather?.(inner);
    } else if(decision === 'declined'){
        if(inner) inner.innerHTML = `<div class="weather-error">Location not granted. <span onclick="_p10askLocationAgain()">Enable</span></div>`;
    } else {
        // Show modal
        _p10buildLocationModal();
        requestAnimationFrame(()=>{
            const m = document.getElementById('p10-location-modal');
            if(m) m.classList.add('show');
        });
        if(inner) inner.innerHTML = `<div class="weather-loading"><i class="fa-solid fa-location-dot w-spin"></i><span>Waiting for permission…</span></div>`;
    }
}

/* Patch the weather widget to use our modal instead of just calling geolocation directly */
function _p10patchWeatherWidget(){
    // Intercept the widget-weather rendering once it exists
    function _tryPatch(){
        const ww = document.getElementById('widget-weather');
        if(!ww){ setTimeout(_tryPatch, 400); return; }
        const inner = document.getElementById('weather-inner');
        if(!inner){ setTimeout(_tryPatch, 400); return; }
        // Check if content is empty / loading-state — inject our gated version
        const decision = _p10lsGet('p10_location_decision', null);
        if(decision !== 'allowed'){
            // Replace with gated version
            _p10promptLocation(inner);
        }
    }
    _tryPatch();
}

/* ================================================================
   SECTION 3 — CUSTOM CONFIRM MODAL (replaces browser confirm())
   ================================================================ */
function _p10buildConfirmModal(){
    if(document.getElementById('p10-confirm-modal')) return;
    const el = document.createElement('div');
    el.id = 'p10-confirm-modal';
    el.innerHTML = `
        <div class="p10-confirm-box">
            <div class="p10-confirm-icon" id="p10-confirm-icon">
                <i class="fa-solid fa-trash"></i>
            </div>
            <div class="p10-confirm-title" id="p10-confirm-title">Delete Formula</div>
            <div class="p10-confirm-desc"  id="p10-confirm-desc">
                This formula will be permanently deleted. This cannot be undone.
            </div>
            <div class="p10-confirm-btns">
                <button class="p10-confirm-cancel" onclick="_p10confirmNo()">Cancel</button>
                <button class="p10-confirm-ok" id="p10-confirm-ok-btn" onclick="_p10confirmYes()">Delete</button>
            </div>
        </div>
    `;
    document.body.appendChild(el);
}

let _p10_confirmResolve = null;

function _p10confirm({ title='Are you sure?', desc='This cannot be undone.', okLabel='Delete', iconClass='fa-trash', iconColor='#ef4444' } = {}){
    _p10buildConfirmModal();
    document.getElementById('p10-confirm-title').textContent = title;
    document.getElementById('p10-confirm-desc').textContent  = desc;
    const okBtn = document.getElementById('p10-confirm-ok-btn');
    if(okBtn) okBtn.textContent = okLabel;
    const iconEl = document.getElementById('p10-confirm-icon');
    if(iconEl){
        iconEl.innerHTML = `<i class="fa-solid ${iconClass}"></i>`;
        iconEl.style.color = iconColor;
        iconEl.style.background = iconColor + '18';
        iconEl.style.borderColor = iconColor + '30';
    }
    return new Promise(resolve => {
        _p10_confirmResolve = resolve;
        const modal = document.getElementById('p10-confirm-modal');
        modal.classList.add('show');
    });
}

window._p10confirmYes = function(){
    const m = document.getElementById('p10-confirm-modal');
    if(m) m.classList.remove('show');
    if(_p10_confirmResolve){ _p10_confirmResolve(true); _p10_confirmResolve=null; }
};
window._p10confirmNo = function(){
    const m = document.getElementById('p10-confirm-modal');
    if(m) m.classList.remove('show');
    if(_p10_confirmResolve){ _p10_confirmResolve(false); _p10_confirmResolve=null; }
};

// Close on backdrop click
document.addEventListener('click', e => {
    const m = document.getElementById('p10-confirm-modal');
    if(m && m.classList.contains('show') && e.target === m) _p10confirmNo();
    const lm = document.getElementById('p10-location-modal');
    if(lm && lm.classList.contains('show') && e.target === lm) _p10locationDecline();
});

/* Patch formulaDelete to use our modal */
function _p10patchFormulaDelete(){
    function _tryPatch(){
        if(typeof window.formulaDelete !== 'function'){ setTimeout(_tryPatch, 300); return; }
        if(window._p10_formulaDeletePatched) return;
        window._p10_formulaDeletePatched = true;
        window.formulaDelete = async function(id){
            const items = _p10dbGet('os_formulas', []);
            const f = items.find(x => x.id === id);
            const name = f ? (f.title || 'this formula') : 'this formula';
            const yes = await _p10confirm({
                title: 'Delete Formula',
                desc: `"${name}" will be permanently deleted.`,
                okLabel: 'Delete', iconClass: 'fa-trash', iconColor: '#ef4444'
            });
            if(!yes) return;
            _p10dbSet('os_formulas', items.filter(x => x.id !== id));
            if(typeof window.renderFormulas === 'function') window.renderFormulas();
            if(typeof window.renderFormulaSubjectBar === 'function') window.renderFormulaSubjectBar();
            _p10toast('Formula deleted.');
        };
    }
    _tryPatch();
}

/* ================================================================
   SECTION 4 — FORMULA SUBJECT DROPDOWN
   ================================================================ */
const P10_FORMULA_SUBJECTS = [
    { value: 'Math',       label: 'Math',       icon: 'fa-square-root-alt', color: '#3b82f6' },
    { value: 'Physics',    label: 'Physics',     icon: 'fa-atom',            color: '#8b5cf6' },
    { value: 'Chemistry',  label: 'Chemistry',   icon: 'fa-flask',           color: '#22c55e' },
    { value: 'Biology',    label: 'Biology',     icon: 'fa-dna',             color: '#f59e0b' },
    { value: 'Economics',  label: 'Economics',   icon: 'fa-chart-line',      color: '#ec4899' },
    { value: 'Other',      label: 'Other',       icon: 'fa-circle-question', color: '#6b7280' },
];

function _p10patchFormulaModal(){
    // Replace the plain text subject input with a proper select dropdown
    function _tryPatch(){
        const subjectInput = document.getElementById('formula-modal-subject');
        if(!subjectInput || subjectInput.dataset.p10patched){ setTimeout(_tryPatch, 400); return; }
        subjectInput.dataset.p10patched = 'true';
        
        // Build select element
        const wrap = document.createElement('div');
        wrap.id = 'formula-modal-subject-wrap';
        const select = document.createElement('select');
        select.id = 'p10-formula-subj-select';
        select.className = 'bare-input w-full mb-4';
        select.style.cssText = 'appearance:none;-webkit-appearance:none;cursor:pointer;padding-right:24px;';
        select.innerHTML = `<option value="">— Select subject —</option>` +
            P10_FORMULA_SUBJECTS.map(s => `<option value="${s.value}">${s.label}</option>`).join('');
        
        // Arrow decoration
        const arrow = document.createElement('span');
        arrow.className = 'formula-modal-subj-arrow';
        arrow.innerHTML = '<i class="ph-bold ph-caret-down"></i>';
        
        wrap.appendChild(select);
        wrap.appendChild(arrow);
        
        // Replace the original input with our select
        subjectInput.parentNode.insertBefore(wrap, subjectInput);
        subjectInput.style.display = 'none';
        
        // Sync select → hidden input so existing formulaSave() still reads it
        select.addEventListener('change', () => {
            subjectInput.value = select.value;
        });
        
        // Patch formulaOpenModal to sync value on open
        if(typeof window.formulaOpenModal === 'function' && !window._p10_formulaOpenPatched){
            window._p10_formulaOpenPatched = true;
            const _orig = window.formulaOpenModal;
            window.formulaOpenModal = function(id){
                _orig(id);
                setTimeout(() => {
                    const val = document.getElementById('formula-modal-subject')?.value || '';
                    const sel = document.getElementById('p10-formula-subj-select');
                    if(sel) sel.value = val;
                }, 50);
            };
        }
    }
    _tryPatch();
}

/* ================================================================
   SECTION 5 — ENHANCED FORMULA SUBJECT PILLS
   ================================================================ */
function _p10patchFormulaSubjectBar(){
    // Override renderFormulaSubjectBar to use icons + predefined subjects
    function _tryPatch(){
        if(typeof window.renderFormulaSubjectBar !== 'function'){ setTimeout(_tryPatch, 400); return; }
        if(window._p10_formulaBarPatched) return;
        window._p10_formulaBarPatched = true;

        const _origRenderFormulas = window.renderFormulas;

        window.renderFormulaSubjectBar = function(){
            const bar = document.getElementById('formula-subject-bar');
            if(!bar) return;
            const items = _p10dbGet('os_formulas', []);
            const currentSubj = window._p10_fSubject || 'all';
            
            // Count per subject
            const counts = {};
            items.forEach(f => { if(f.subject) counts[f.subject] = (counts[f.subject]||0) + 1; });
            
            // Fixed subjects + any custom ones from user's formulas
            const fixedSubjects = P10_FORMULA_SUBJECTS.map(s => s.value);
            const allSubjectsInData = Object.keys(counts);
            const customSubjects = allSubjectsInData.filter(s => !fixedSubjects.includes(s));
            
            // All pill
            const allActive = currentSubj === 'all';
            let html = `<button class="formula-pill${allActive?' active':''}" onclick="p10FormulaSetSubject('all')">
                <i class="fa-solid fa-border-all"></i> All
                <span style="margin-left:3px;opacity:.6;font-size:.65rem;">${items.length}</span>
            </button>`;
            
            // Fixed subjects (only show if they have formulas or always show core ones)
            P10_FORMULA_SUBJECTS.forEach(s => {
                const count = counts[s.value] || 0;
                const active = currentSubj === s.value;
                html += `<button class="formula-pill${active?' active':''}" 
                                  onclick="p10FormulaSetSubject('${s.value}')"
                                  style="${active ? '' : `--pill-c:${s.color}`}">
                    <i class="fa-solid ${s.icon}"></i> ${s.label}
                    ${count > 0 ? `<span style="margin-left:3px;opacity:.6;font-size:.65rem;">${count}</span>` : ''}
                </button>`;
            });
            
            // Custom subjects not in our list
            customSubjects.forEach(s => {
                const count = counts[s] || 0;
                const active = currentSubj === s;
                html += `<button class="formula-pill${active?' active':''}" onclick="p10FormulaSetSubject('${_p10esc(s)}')">
                    <i class="fa-solid fa-circle-question"></i> ${_p10esc(s)}
                    ${count > 0 ? `<span style="margin-left:3px;opacity:.6;font-size:.65rem;">${count}</span>` : ''}
                </button>`;
            });
            
            bar.innerHTML = html;
        };
    }
    _tryPatch();
}

// Separate subject state for p10 (so we don't conflict with grades-forum-core.js internal var)
window._p10_fSubject = 'all';
window.p10FormulaSetSubject = function(subj){
    window._p10_fSubject = subj;
    // Also update grades-forum-core.js internal state via its function
    if(typeof window.formulaSetSubject === 'function') window.formulaSetSubject(subj);
    else {
        window.renderFormulaSubjectBar();
        if(typeof window.renderFormulas === 'function') window.renderFormulas();
    }
};

/* ================================================================
   SECTION 6 — SETTINGS AS A PROPER TAB
   ================================================================ */

function _p10buildSettingsTab(){
    // 1. Add Settings button to sidebar nav (at the bottom)
    if(!document.getElementById('btn-settings')){
        const oldGear = document.querySelector('button[onclick*="modal-settings"]:not(.p9-s-nav-btn):not(.p10-stab-nav-btn)');
        if(oldGear){
            // Replace its onclick
            oldGear.id = 'btn-settings';
            oldGear.setAttribute('onclick', "switchTab('settings')");
        } else {
            // Inject new button
            const nav = document.querySelector('nav .mt-auto');
            if(nav){
                const btn = document.createElement('button');
                btn.id = 'btn-settings';
                btn.className = 'nav-btn';
                btn.setAttribute('data-tooltip', 'Settings');
                btn.setAttribute('onclick', "switchTab('settings')");
                btn.innerHTML = '<i class="ph ph-gear text-xl"></i>';
                nav.insertBefore(btn, nav.firstChild);
            }
        }
    }

    // 2. Inject #view-settings into main scroll area
    if(!document.getElementById('view-settings')){
        const main = document.getElementById('main-scroll');
        if(!main) return;
        const div = document.createElement('div');
        div.id = 'view-settings';
        div.className = 'hidden fade-in';
        div.innerHTML = _p10settingsHTML();
        main.querySelector('main, #main-content') ?
            main.querySelector('main, #main-content').appendChild(div) :
            main.appendChild(div);
    }

    // 3. Patch openModal to use switchTab for settings
    function _tryPatchOpenModal(){
        if(typeof window.openModal !== 'function'){ setTimeout(_tryPatchOpenModal, 200); return; }
        if(window._p10_openModalPatched) return;
        window._p10_openModalPatched = true;
        const _orig = window.openModal;
        window.openModal = function(id){
            if(id === 'modal-settings'){
                if(typeof window.switchTab === 'function') window.switchTab('settings');
                return;
            }
            _orig(id);
        };
    }
    _tryPatchOpenModal();

    // 4. Patch switchTab to include 'settings'
    function _tryPatchSwitchTab(){
        if(typeof window.switchTab !== 'function'){ setTimeout(_tryPatchSwitchTab, 200); return; }
        if(window._p10_switchTabPatched) return;
        window._p10_switchTabPatched = true;
        const _orig = window.switchTab;
        window.switchTab = function(name){
            if(name === 'settings'){
                // Hide all other views
                document.querySelectorAll('[id^="view-"]').forEach(v => {
                    v.classList.add('hidden');
                    v.classList.remove('active');
                });
                // Show settings
                const sv = document.getElementById('view-settings');
                if(sv){ sv.classList.remove('hidden'); sv.classList.add('active'); }
                // Update nav buttons
                document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
                const settBtn = document.getElementById('btn-settings');
                if(settBtn) settBtn.classList.add('active');
                // Sync values
                _p10syncSettingsValues();
                return;
            }
            _orig(name);
            // Hide settings view when switching away
            const sv = document.getElementById('view-settings');
            if(sv){ sv.classList.add('hidden'); sv.classList.remove('active'); }
        };
    }
    _tryPatchSwitchTab();
}

function _p10settingsHTML(){
    const accentSwatches = [
        ['#3b82f6','Blue'],['#ef4444','Red'],['#10b981','Emerald'],
        ['#8b5cf6','Violet'],['#f59e0b','Amber'],['#ec4899','Pink'],
        ['#14b8a6','Teal'],['#f97316','Orange'],['#06b6d4','Cyan'],['#84cc16','Lime']
    ].map(([c,n]) =>
        `<div class="p10-accent-swatch" style="background:${c}" title="${n}"
              onclick="if(typeof setAccent==='function')setAccent('${c}');_p10refreshAccentSwatches('${c}')"></div>`
    ).join('');

    const navItems = [
        { page:'profile',       icon:'fa-user',          label:'Profile' },
        { page:'appearance',    icon:'fa-palette',       label:'Appearance' },
        { page:'timer',         icon:'fa-stopwatch',     label:'Focus & Timer' },
        { page:'notifications', icon:'fa-bell',          label:'Notifications' },
        { section:'Tools' },
        { page:'data',          icon:'fa-database',      label:'Data & Sync' },
        { page:'widgets',       icon:'fa-th-large',      label:'Widgets' },
        { page:'shortcuts',     icon:'fa-keyboard',      label:'Shortcuts' },
        { section:'More' },
        { page:'feedback',      icon:'fa-comment-dots',  label:'Feedback' },
        { page:'about',         icon:'fa-circle-info',   label:'About' },
    ];
    const sidebarHTML = navItems.map(item => {
        if(item.section) return `<div class="p10-stab-section-lbl">${item.section}</div>`;
        return `<button class="p10-stab-nav-btn ${item.page==='profile'?'active':''}"
                        data-page="${item.page}"
                        onclick="_p10switchSettingsPage('${item.page}')">
            <i class="fa-solid ${item.icon}"></i> ${item.label}
        </button>`;
    }).join('');

    const shortcuts = [
        ['Alt + 1–9','Switch tab by number'],['Alt + T','New Task'],
        ['Alt + N','New Note'],['Esc','Close dialog'],['Space','Flip flashcard'],
        ['← →','Mark card hard / easy'],['Ctrl+Enter','Submit forum post'],
        ['Tab / Shift+Tab','Indent note bullet'],
    ].map(([k,v])=>`<div class="p10-row"><div class="p10-row-lbl">${v}</div><span class="p10-kbd">${k}</span></div>`).join('');

    return `
    <div id="p10-stab-sidebar">${sidebarHTML}
        <div style="border-top:1px solid rgba(255,255,255,.06);padding-top:10px;margin-top:12px;">
            <button class="p10-stab-nav-btn" style="color:#f87171;"
                    onclick="if(typeof logOut==='function')logOut()">
                <i class="ph-bold ph-sign-out"></i> Sign Out
            </button>
        </div>
    </div>
    <div id="p10-stab-content">

        <!-- ── PROFILE ── -->
        <div class="p10-s-page active" id="p10-page-profile">
            <div class="p10-page-title">My <span>Profile</span></div>
            <div class="p10-section">
                <div class="p10-section-title">Avatar</div>
                <div class="p10-row" style="flex-direction:column;align-items:flex-start;gap:16px;">
                    <div style="display:flex;align-items:center;gap:18px;">
                        <div class="p10-avatar-display" id="p10-avatar-preview-tab"
                             onclick="document.getElementById('profile-img-input').click()"
                             title="Click to upload photo">
                        </div>
                        <div>
                            <div style="font-size:.85rem;font-weight:600;margin-bottom:4px;">Profile Picture</div>
                            <div style="font-size:.72rem;color:var(--text-muted);margin-bottom:10px;">
                                Shown on forum posts and your profile
                            </div>
                            <button class="p10-btn p10-btn-ghost" style="font-size:.78rem;padding:6px 14px;"
                                    onclick="document.getElementById('profile-img-input').click()">
                                <i class="ph-bold ph-upload" style="margin-right:5px;"></i>Upload Photo
                            </button>
                        </div>
                    </div>
                    <div style="width:100%;">
                        <div style="font-size:.7rem;text-transform:uppercase;letter-spacing:.08em;font-weight:800;color:var(--text-muted);margin-bottom:8px;">
                            Avatar Background
                        </div>
                        <div class="p10-bg-swatches" id="p10-bg-swatches">
                            ${['#3b82f6','#8b5cf6','#ec4899','#10b981','#f59e0b','#ef4444','#1a1a2e','#0f172a'].map(c=>
                                `<div class="p10-bg-swatch" style="background:${c}" onclick="setAvatarBg('${c}');_p10syncAvatar()"></div>`
                            ).join('')}
                            <input type="color" title="Custom color" style="width:24px;height:24px;border-radius:50%;padding:0;border:2px solid rgba(255,255,255,.2);cursor:pointer;"
                                   onchange="setAvatarBg(this.value);_p10syncAvatar()">
                        </div>
                    </div>
                    <div style="width:100%;">
                        <div style="font-size:.7rem;text-transform:uppercase;letter-spacing:.08em;font-weight:800;color:var(--text-muted);margin-bottom:8px;">
                            Choose an Avatar
                        </div>
                        <div class="p10-emoji-grid">
                            ${(window.SOS_AVATAR_VALUES||[]).map(e=>`<button class="p10-emoji-opt" data-val="${e}" onclick="setProfileEmoji(this.dataset.val);_p10syncAvatar()">${window.sosIconHtml(e)}</button>`).join('')}
                        </div>
                    </div>
                </div>
            </div>
            <div class="p10-section">
                <div class="p10-section-title">Identity</div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Your Name</div><div class="p10-row-sub">Shown on your profile & forum</div></div>
                    <input id="p10-name-input" type="text" class="p10-input" placeholder="Your name"
                           style="width:160px;text-align:right;"
                           oninput="_p10setName(this.value)">
                </div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Language</div></div>
                    <select id="p10-lang-select" class="p10-select"
                            onchange="if(typeof setLanguage==='function')setLanguage(this.value)">
                        <option value="en">English</option>
                        <option value="nl">Nederlands</option>
                    </select>
                </div>
            </div>
        </div>

        <!-- ── APPEARANCE ── -->
        <div class="p10-s-page" id="p10-page-appearance">
            <div class="p10-page-title">App <span>Appearance</span></div>
            <div class="p10-section">
                <div class="p10-section-title">Theme</div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Light Mode</div><div class="p10-row-sub">Toggle dark ↔ light</div></div>
                    <div id="p10-theme-toggle" class="p10-toggle" onclick="_p10toggleTheme()"></div>
                </div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Follow System Theme</div><div class="p10-row-sub">Auto-switch based on OS preference</div></div>
                    <div id="p10-sys-theme-toggle" class="p10-toggle" onclick="_p10toggleSysTheme()"></div>
                </div>
            </div>
            <div class="p10-section">
                <div class="p10-section-title">Accent Color</div>
                <div class="p10-accent-grid" style="padding:10px 0 14px;">${accentSwatches}
                    <input type="color" title="Custom" class="p10-accent-custom-input"
                           onchange="if(typeof setAccent==='function')setAccent(this.value);_p10refreshAccentSwatches(this.value)">
                </div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Clock Color</div></div>
                    <input type="color" id="p10-clock-color" value="#ffffff"
                           onchange="if(typeof setClockColor==='function')setClockColor(this.value)"
                           style="width:32px;height:32px;border-radius:50%;padding:0;border:2px solid rgba(255,255,255,.15);cursor:pointer;">
                </div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Background Tint</div><div class="p10-row-sub">Ambient glow color</div></div>
                    <input type="color" id="p10-bg-color"
                           onchange="if(typeof setBg==='function')setBg(this.value)"
                           style="width:32px;height:32px;border-radius:50%;padding:0;border:2px solid rgba(255,255,255,.15);cursor:pointer;">
                </div>
            </div>
            <div class="p10-section">
                <div class="p10-section-title">Typography & Layout</div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Font Scale</div></div>
                    <div class="p10-font-btns">
                        <button class="p10-font-btn" onclick="if(typeof setFontScale==='function')setFontScale(.85);_p10refreshFontBtns(.85)">S</button>
                        <button class="p10-font-btn active" onclick="if(typeof setFontScale==='function')setFontScale(1);_p10refreshFontBtns(1)">M</button>
                        <button class="p10-font-btn" onclick="if(typeof setFontScale==='function')setFontScale(1.12);_p10refreshFontBtns(1.12)">L</button>
                    </div>
                </div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Show Seconds on Clock</div></div>
                    <div id="p10-secs-toggle" class="p10-toggle" onclick="_p10toggleSeconds()"></div>
                </div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Compact Widget Mode</div><div class="p10-row-sub">Denser widget layout</div></div>
                    <div id="p10-compact-toggle" class="p10-toggle" onclick="_p10toggleCompact()"></div>
                </div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Reduced Motion</div><div class="p10-row-sub">Minimize animations throughout the app</div></div>
                    <div id="p10-motion-toggle" class="p10-toggle" onclick="_p10toggleMotion()"></div>
                </div>
            </div>
        </div>

        <!-- ── FOCUS & TIMER ── -->
        <div class="p10-s-page" id="p10-page-timer">
            <div class="p10-page-title">Focus <span>& Timer</span></div>
            <div class="p10-section">
                <div class="p10-section-title">Pomodoro Durations</div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Focus Duration</div><div class="p10-row-sub">Minutes per focus block</div></div>
                    <input type="number" id="p10-pomo-focus" class="p10-input p10-num-input" value="25" min="1" max="120"
                           onchange="if(typeof setCustomPomodoro==='function')setCustomPomodoro(this.value)">
                </div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Short Break</div></div>
                    <input type="number" id="p10-pomo-short" class="p10-input p10-num-input" value="5" min="1" max="30"
                           onchange="_p10setPomoTime('short', this.value)">
                </div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Long Break</div></div>
                    <input type="number" id="p10-pomo-long" class="p10-input p10-num-input" value="15" min="1" max="60"
                           onchange="_p10setPomoTime('long', this.value)">
                </div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Sessions Before Long Break</div></div>
                    <input type="number" id="p10-pomo-sessions" class="p10-input p10-num-input" value="4" min="1" max="10"
                           onchange="_p10lsSet('p9_pomo_sessions', parseInt(this.value))">
                </div>
            </div>
            <div class="p10-section">
                <div class="p10-section-title">Behaviour</div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Timer Sound</div><div class="p10-row-sub">Play a chime when session ends</div></div>
                    <div id="p10-timer-sound-toggle" class="p10-toggle on" onclick="_p10toggleTimerSound()"></div>
                </div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Auto-start Breaks</div><div class="p10-row-sub">Automatically start the break timer</div></div>
                    <div id="p10-autobreak-toggle" class="p10-toggle" onclick="_p10toggleAutoBreak()"></div>
                </div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Daily Study Goal</div><div class="p10-row-sub">Target focus sessions per day</div></div>
                    <input type="number" id="p10-daily-goal" class="p10-input p10-num-input" value="4" min="1" max="20"
                           onchange="_p10lsSet('p9_daily_goal', parseInt(this.value))">
                </div>
            </div>
        </div>

        <!-- ── NOTIFICATIONS ── -->
        <div class="p10-s-page" id="p10-page-notifications">
            <div class="p10-page-title">Notifications</div>
            <div class="p10-section">
                <div class="p10-section-title">Browser Notifications</div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Calendar Reminders</div><div class="p10-row-sub">Alerts for upcoming events</div></div>
                    <button class="p10-btn p10-btn-ghost" onclick="if(typeof requestCalNotifications==='function')requestCalNotifications()">Enable</button>
                </div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Task Due Alerts</div><div class="p10-row-sub">Reminders for tasks due today</div></div>
                    <button class="p10-btn p10-btn-ghost" onclick="if(typeof requestTaskNotifications==='function')requestTaskNotifications()">Enable</button>
                </div>
            </div>
            <div class="p10-section">
                <div class="p10-section-title">Preferences</div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Exam Warning (days before)</div></div>
                    <input type="number" id="p10-exam-warn" class="p10-input p10-num-input" value="14" min="1" max="60"
                           onchange="_p10lsSet('p9_exam_warn_days', parseInt(this.value))">
                </div>
            </div>
        </div>

        <!-- ── DATA ── -->
        <div class="p10-s-page" id="p10-page-data">
            <div class="p10-page-title">Data <span>& Sync</span></div>
            <div class="p10-section">
                <div class="p10-section-title">Backup</div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Export All Data</div><div class="p10-row-sub">Download a full JSON backup</div></div>
                    <button class="p10-btn p10-btn-ghost" onclick="if(typeof exportAllData==='function')exportAllData()">Export</button>
                </div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Import Data</div><div class="p10-row-sub">Restore from a backup file</div></div>
                    <button class="p10-btn p10-btn-ghost" onclick="document.getElementById('import-all-input')?.click()">Import</button>
                </div>
            </div>
            <div class="p10-section">
                <div class="p10-section-title">Academic</div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Grade Scale</div></div>
                    <select class="p10-select" id="p10-grade-scale" onchange="(window._p42setGradeSystem?_p42setGradeSystem(this.value):_p10lsSet('p9_grade_scale',this.value))">
                        <option value="pct">Percentage (0–100%)</option>
                        <option value="ten">Out of 10</option>
                        <option value="twenty">Out of 20</option>
                        <option value="letter">Letter (A–F)</option>
                    </select>
                </div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Week Starts On</div></div>
                    <select class="p10-select" id="p10-week-start" onchange="_p10lsSet('p9_week_start',this.value)">
                        <option value="mon">Monday</option>
                        <option value="sun">Sunday</option>
                    </select>
                </div>
            </div>
            <div class="p10-section">
                <div class="p10-section-title">Notes AI (Optional)</div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Enable Groq Notes Chat</div><div class="p10-row-sub">Shows the chat icon in Notes</div></div>
                    <div id="p10-groq-enabled-toggle" class="p10-toggle" onclick="if(typeof toggleGroqNotesEnabled==='function')toggleGroqNotesEnabled()"></div>
                </div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Groq API Key</div></div>
                    <input type="password" id="p10-groq-api-key" class="p10-input" placeholder="gsk_..."
                           oninput="if(typeof setGroqNotesApiKey==='function')setGroqNotesApiKey(this.value)">
                </div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Gemini API Key</div></div>
                    <input type="password" id="p10-gemini-api-key" class="p10-input" placeholder="AIza..."
                           oninput="if(typeof setGeminiNotesApiKey==='function')setGeminiNotesApiKey(this.value)">
                </div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl">Default Chat Model</div></div>
                    <select class="p10-select" id="p10-groq-default-model"
                            onchange="if(typeof setGroqDefaultModel==='function')setGroqDefaultModel(this.value)">
                        <option value="groq:llama-3.1-8b-instant">Groq · llama-3.1-8b-instant</option>
                        <option value="groq:llama-3.3-70b-versatile">Groq · llama-3.3-70b-versatile</option>
                        <option value="gemini:gemini-2.0-flash">Gemini · gemini-2.0-flash</option>
                        <option value="gemini:gemini-1.5-flash">Gemini · gemini-1.5-flash</option>
                    </select>
                </div>
                <div class="p10-row">
                    <div class="p10-row-sub">Setup: add one or both keys, enable Notes AI, then use the sparkle icon in Notes.</div>
                </div>
            </div>
            <div class="p10-section">
                <div class="p10-section-title">Danger Zone</div>
                <div class="p10-row">
                    <div><div class="p10-row-lbl" style="color:#f87171;">Reset All Data</div><div class="p10-row-sub">Permanently delete all your data</div></div>
                    <button class="p10-btn p10-btn-danger" onclick="if(typeof resetAllData==='function')resetAllData()">Reset</button>
                </div>
            </div>
        </div>

        <!-- ── WIDGETS ── -->
        <div class="p10-s-page" id="p10-page-widgets">
            <div class="p10-page-title">Dashboard <span>Widgets</span></div>
            <div class="p10-section">
                <div class="p10-section-title">Visible Widgets</div>
                <div id="p10-widget-list">
                    ${[
                        {id:'links',key:'links',label:'Quick Links'},
                        {id:'goals',key:'goals',label:'Daily Goals'},
                        {id:'upnext',key:'upnext',label:'Up Next'},
                        {id:'studystats',key:'studystats',label:'Study Stats'},
                        {id:'grades',key:'grades',label:'Grades Overview'},
                        {id:'minicalendar',key:'minicalendar',label:'Upcoming Events'},
                        {id:'quicknote',key:'quicknote',label:'Quick Note'},
                        {id:'exams',key:'exams',label:'Exam Countdown'},
                        {id:'music',key:'music',label:'Music Player'},
                        {id:'forum',key:'forum',label:'Forum Quick Ask'},
                        {id:'weather',key:'weather',label:'Weather'},
                        {id:'quote',key:'quote',label:'Quote of the Day'},
                        {id:'habits',key:'habits',label:'Study Habits'},
                    ].map(w=>`
                        <div class="p10-row">
                            <div class="p10-row-lbl">${w.label}</div>
                            <div id="p10-wt-${w.id}" class="p10-toggle on"
                                 onclick="_p10toggleWidget('${w.key}', this)"></div>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>

        <!-- ── SHORTCUTS ── -->
        <div class="p10-s-page" id="p10-page-shortcuts">
            <div class="p10-page-title">Keyboard <span>Shortcuts</span></div>
            <div class="p10-section">
                <div class="p10-section-title">All Shortcuts</div>
                ${shortcuts}
            </div>
        </div>

        <!-- ── FEEDBACK ── -->
        <div class="p10-s-page" id="p10-page-feedback">
            <div class="p10-page-title">Send <span>Feedback</span></div>
            <div class="p10-section" style="padding-bottom:16px;">
                <div class="p10-section-title">Message</div>
                <div class="p10-row" style="flex-direction:column;align-items:flex-start;gap:8px;">
                    <div class="p10-row-lbl">Feedback Type</div>
                    <select class="p10-select" id="p10-fb-type" style="width:100%;">
                        <option value="general">General Feedback</option>
                        <option value="bug">Bug Report</option>
                        <option value="feature">Feature Request</option>
                        <option value="praise">Compliment</option>
                    </select>
                </div>
                <div class="p10-row" style="flex-direction:column;align-items:flex-start;gap:8px;">
                    <div class="p10-row-lbl">Your Message</div>
                    <textarea class="p10-textarea" id="p10-fb-text"
                              placeholder="Tell us anything — bugs, ideas, or just say hi!"></textarea>
                </div>
                <div style="display:flex;gap:10px;padding:12px 0 4px;align-items:center;">
                    <button class="p10-btn p10-btn-primary" onclick="_p10submitFeedback()">
                        <i class="fa-solid fa-paper-plane" style="margin-right:6px;"></i>Send
                    </button>
                    <div id="p10-feedback-status"></div>
                </div>
            </div>
            <p style="font-size:.74rem;color:var(--text-muted);line-height:1.7;padding:0 2px;">
                Feedback is sent to <strong style="color:var(--accent);">lars.dehairs@gmail.com</strong>.
                We read every message and aim to reply within a few days. Thank you!
            </p>
        </div>

        <!-- ── ABOUT ── -->
        <div class="p10-s-page" id="p10-page-about">
            <div class="p10-page-title">About <span>StudentOS</span></div>
            <div class="p10-about-card">
                <div class="p10-about-icon"><i class="fa-solid fa-graduation-cap"></i></div>
                <div>
                    <div style="font-size:1.05rem;font-weight:700;">Student OS</div>
                    <div style="font-size:.72rem;color:var(--text-muted);margin-top:3px;">Version 2.0 &middot; AGPL-3.0 &middot; by Lars Dehairs</div>
                    <div style="font-size:.78rem;color:var(--text-muted);margin-top:2px;">A minimalist productivity dashboard for students.</div>
                </div>
            </div>

            <div class="sos-about-links">
                <a class="sos-about-btn" href="https://github.com/LD-beepbeep/SCHOOL" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-github"></i><span><b>Main repository</b><small>Source code on GitHub</small></span><i class="fa-solid fa-arrow-up-right-from-square sos-about-ext"></i></a>
                <a class="sos-about-btn" href="https://ld-beepbeep.github.io/SCHOOL/privacy" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-shield-halved"></i><span><b>Privacy Policy</b><small>What is stored and where</small></span><i class="fa-solid fa-arrow-up-right-from-square sos-about-ext"></i></a>
                <a class="sos-about-btn" href="https://ld-beepbeep.github.io/SCHOOL/changelog" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-clock-rotate-left"></i><span><b>Changelog</b><small>What is new in each version</small></span><i class="fa-solid fa-arrow-up-right-from-square sos-about-ext"></i></a>
                <a class="sos-about-btn" href="https://github.com/LD-beepbeep/SCHOOL/blob/main/LICENSE" target="_blank" rel="noopener noreferrer"><i class="fa-solid fa-scale-balanced"></i><span><b>LICENSE file</b><small>AGPL-3.0 in the repository</small></span><i class="fa-solid fa-arrow-up-right-from-square sos-about-ext"></i></a>
                <button type="button" class="sos-about-btn" onclick="window.sosStartOnboarding && window.sosStartOnboarding({replay:true})"><i class="fa-solid fa-circle-play"></i><span><b>Replay onboarding</b><small>Walk through the intro again</small></span></button>
            </div>

            <div class="sos-about-sec">
                <h4><i class="fa-solid fa-book-open"></i> About the project</h4>
                <p>A glassmorphism-inspired dashboard built for students: no bloat, no ads, just a clean space to get work done.</p>
                <ul>
                    <li><strong>Tasks and notes</strong> in a distraction-free interface.</li>
                    <li><strong>Flashcards</strong> designed around active recall.</li>
                    <li><strong>Whiteboard</strong> for diagrams, mind maps and quick sketches.</li>
                    <li><strong>Cloud sync</strong> across devices with Google, GitHub or email sign-in.</li>
                </ul>
                <p style="margin-top:8px;"><strong>Built with</strong> HTML5, Tailwind CSS and vanilla JavaScript, with Firebase for authentication and Firestore. AI models helped write parts of the code, which is always reviewed by hand.</p>
            </div>

            <div class="sos-about-sec">
                <h4><i class="fa-solid fa-quote-left"></i> Cite Student OS</h4>
                <p>Using Student OS in research or a project? Please give credit.</p>
                <div class="sos-about-cite" id="sos-cite-apa">Dehairs, L. (2026). Student OS: A minimalist productivity dashboard! (Version 2.0) [Computer software]. https://github.com/LD-beepbeep/SCHOOL</div>
                <button type="button" class="sos-about-copy" onclick="sosCopyCitation('apa', this)"><i class="fa-regular fa-copy"></i> Copy APA</button>
                <button type="button" class="sos-about-copy" onclick="sosCopyCitation('bibtex', this)"><i class="fa-regular fa-copy"></i> Copy BibTeX</button>
            </div>

            <div class="sos-about-sec">
                <h4><i class="fa-solid fa-scale-balanced"></i> Licence and branding</h4>
                <p>Student OS is open source under the <strong>GNU Affero General Public License v3.0</strong>. If you host a public version, link to the source of your version, including any changes, as the AGPL-3.0 requires.</p>
                <p>The logo and the site's specific UI design are personal brand assets. Forks are welcome, but please remove the original branding or clearly state that yours is a fork.</p>
            </div>
        </div>

    </div><!-- /p10-stab-content -->
    `;
}

/* ================================================================
   SECTION 7 — SETTINGS INTERACTION HANDLERS
   ================================================================ */
window._p10switchSettingsPage = function(page){
    document.querySelectorAll('.p10-s-page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.p10-stab-nav-btn').forEach(b => b.classList.toggle('active', b.dataset.page === page));
    const p = document.getElementById('p10-page-' + page);
    if(p) p.classList.add('active');
    // Sync avatar when visiting profile
    if(page === 'profile') _p10syncAvatar();
};

window._p10toggleTheme = function(){
    if(typeof toggleTheme === 'function') toggleTheme();
    setTimeout(() => {
        const isLight = document.documentElement.hasAttribute('data-theme');
        const t = document.getElementById('p10-theme-toggle');
        if(t) t.classList.toggle('on', isLight);
    }, 50);
};

window._p10toggleSysTheme = function(){
    const cur = _p10lsGet('p9_sys_theme', false);
    _p10lsSet('p9_sys_theme', !cur);
    const t = document.getElementById('p10-sys-theme-toggle');
    if(t) t.classList.toggle('on', !cur);
};

window._p10toggleSeconds = function(){
    const cur = _p10lsGet('p9_show_seconds', false);
    _p10lsSet('p9_show_seconds', !cur);
    const t = document.getElementById('p10-secs-toggle');
    if(t) t.classList.toggle('on', !cur);
};

window._p10toggleCompact = function(){
    const cur = _p10lsGet('p9_compact', false);
    _p10lsSet('p9_compact', !cur);
    const t = document.getElementById('p10-compact-toggle');
    if(t) t.classList.toggle('on', !cur);
    document.body.classList.toggle('p9-compact', !cur);
};

window._p10toggleMotion = function(){
    const cur = _p10lsGet('p10_reduced_motion', false);
    _p10lsSet('p10_reduced_motion', !cur);
    const t = document.getElementById('p10-motion-toggle');
    if(t) t.classList.toggle('on', !cur);
    document.documentElement.classList.toggle('p10-reduce-motion', !cur);
};

window._p10toggleTimerSound = function(){
    if(typeof toggleTimerSound === 'function') toggleTimerSound();
    const t = document.getElementById('p10-timer-sound-toggle');
    if(t) t.classList.toggle('on');
};

window._p10toggleAutoBreak = function(){
    const t = document.getElementById('p10-autobreak-toggle');
    if(t) t.classList.toggle('on');
    if(window.pomodoroAutoBreak !== undefined){
        window.pomodoroAutoBreak = !window.pomodoroAutoBreak;
        _p10dbSet('os_pomo_autobreak', window.pomodoroAutoBreak);
    }
};

window._p10setPomoTime = function(type, val){
    // Prefer runtime variable (already hydrated from DB) over localStorage
    const times = (window.pomodoroTimes && (window.pomodoroTimes.focus || window.pomodoroTimes.short || window.pomodoroTimes.long))
        ? Object.assign({}, window.pomodoroTimes)
        : _p10dbGet('os_pomo_times', {focus:25, short:5, long:15});
    times[type] = parseInt(val) || times[type];
    _p10lsSet('os_pomo_times', times);
    _p10dbSet('os_pomo_times', times);
    // Update the runtime variable so the timer uses the new value immediately
    if (window.pomodoroTimes) window.pomodoroTimes[type] = times[type];
    // Reset the timer display when changing focus duration and timer is stopped
    if (type === 'focus' && typeof window.resetTimer === 'function' && !window.tRun) {
        window.resetTimer();
    }
};

window._p10setName = function(val){
    if(typeof setStudentName === 'function') setStudentName(val);
    // Sync the hidden profile-name-input in modal
    const ni = document.getElementById('profile-name-input');
    if(ni) ni.value = val;
};

window._p10refreshAccentSwatches = function(color){
    document.querySelectorAll('.p10-accent-swatch').forEach(s => {
        s.classList.toggle('active', s.style.background.replace(/\s/g,'').toLowerCase() === color.replace(/\s/g,'').toLowerCase());
    });
};
window._p10refreshFontBtns = function(scale){
    const map = { S:.85, M:1, L:1.12 };
    document.querySelectorAll('.p10-font-btn').forEach(b => {
        b.classList.toggle('active', Math.abs(map[b.textContent]-scale) < 0.01);
    });
};

window._p10toggleWidget = function(key, toggleEl){
    const isOn = toggleEl.classList.toggle('on');
    // Use existing setWidgetVisible if available
    if(typeof setWidgetVisible === 'function') setWidgetVisible(key, isOn);
    // Also handle p9 widgets
    if(['weather','quote','habits'].includes(key)){
        const cfg = _p10lsGet('p9_widget_vis', {weather:true,quote:true,habits:true});
        cfg[key] = isOn;
        _p10lsSet('p9_widget_vis', cfg);
        const el = document.getElementById('widget-'+key);
        if(el) el.classList.toggle('widget-hidden', !isOn);
    }
};

window._p10syncAvatar = function(){
    // Mirror the sidebar avatar-preview into p10-avatar-preview-tab
    const src = document.getElementById('avatar-preview');
    const dest = document.getElementById('p10-avatar-preview-tab');
    if(!src || !dest) return;
    dest.innerHTML = src.innerHTML;
    dest.style.background = src.style.background || '';
};

function _p10syncSettingsValues(){
    try {
        // Theme
        const isLight = document.documentElement.hasAttribute('data-theme');
        const tt = document.getElementById('p10-theme-toggle');
        if(tt) tt.classList.toggle('on', isLight);
        // Sys theme
        const st = document.getElementById('p10-sys-theme-toggle');
        if(st) st.classList.toggle('on', _p10lsGet('p9_sys_theme', false));
        // Seconds
        const ss = document.getElementById('p10-secs-toggle');
        if(ss) ss.classList.toggle('on', _p10lsGet('p9_show_seconds', false));
        // Compact
        const ct = document.getElementById('p10-compact-toggle');
        if(ct) ct.classList.toggle('on', _p10lsGet('p9_compact', false));
        // Motion
        const mt = document.getElementById('p10-motion-toggle');
        if(mt) mt.classList.toggle('on', _p10lsGet('p10_reduced_motion', false));
        // Name
        const ni = document.getElementById('p10-name-input');
        if(ni){ const n = document.getElementById('profile-name-input'); if(n) ni.value = n.value; }
        // Lang
        const li = document.getElementById('p10-lang-select');
        if(li){ const l = document.getElementById('lang-select'); if(l) li.value = l.value; }
        // Clock color
        const cp = document.getElementById('p10-clock-color');
        if(cp){ const c = document.getElementById('clock-color-picker'); if(c) cp.value = c.value; }
        // Accent
        const ca = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
        if(ca) _p10refreshAccentSwatches(ca);
        // Font
        const fs = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--font-scale')||1);
        _p10refreshFontBtns(fs);
        // Pomo
        const pf = document.getElementById('p10-pomo-focus');
        if(pf){ const o = document.getElementById('custom-pomodoro'); if(o) pf.value = o.value||25; }
        const times = _p10lsGet('os_pomo_times', {short:5, long:15});
        const ps = document.getElementById('p10-pomo-short'); if(ps) ps.value = times.short||5;
        const pl = document.getElementById('p10-pomo-long');  if(pl) pl.value = times.long||15;
        const pss = document.getElementById('p10-pomo-sessions'); if(pss) pss.value = _p10lsGet('p9_pomo_sessions',4);
        // Goal
        const dg = document.getElementById('p10-daily-goal'); if(dg) dg.value = _p10lsGet('p9_daily_goal',4);
        // Grade scale
        const gs = document.getElementById('p10-grade-scale'); if(gs) gs.value = (window._p42getGradeSystem ? _p42getGradeSystem() : _p10lsGet('p9_grade_scale','twenty'));
        // Week start
        const ws = document.getElementById('p10-week-start'); if(ws) ws.value = _p10lsGet('p9_week_start','mon');
        // Exam warn
        const ew = document.getElementById('p10-exam-warn'); if(ew) ew.value = _p10lsGet('p9_exam_warn_days',14);
        // Widget toggles - sync from existing widget config
        _p10syncWidgetToggles();
        // Avatar
        _p10syncAvatar();
    } catch(e){ console.warn('[p10] settings sync error:', e); }
}

function _p10syncWidgetToggles(){
    const p9vis = _p10lsGet('p9_widget_vis', {weather:true, quote:true, habits:true});
    ['weather','quote','habits'].forEach(k => {
        const t = document.getElementById('p10-wt-'+k);
        if(t) t.classList.toggle('on', p9vis[k] !== false);
    });
    // Standard widgets - check their visibility from DOM
    ['links','goals','upnext','studystats','grades','minicalendar','quicknote','exams','music','forum'].forEach(k => {
        const widgetEl = document.getElementById('widget-'+k) || document.querySelector(`[data-widget="${k}"]`);
        const t = document.getElementById('p10-wt-'+k);
        if(t && widgetEl){
            const hidden = widgetEl.classList.contains('widget-hidden') || widgetEl.style.display === 'none';
            t.classList.toggle('on', !hidden);
        }
    });
}

/* Feedback */
window._p10submitFeedback = function(){
    const type = document.getElementById('p10-fb-type')?.value || 'general';
    const text = document.getElementById('p10-fb-text')?.value?.trim() || '';
    const status = document.getElementById('p10-feedback-status');
    if(!text){ if(status){status.textContent='Please write something first!';status.className='err';} return; }
    if(status){ status.textContent='Sending…'; status.className=''; }
    const subject = encodeURIComponent(`StudentOS Feedback: ${type.charAt(0).toUpperCase()+type.slice(1)}`);
    const body = encodeURIComponent(`Type: ${type}\n\n${text}`);
    const a = document.createElement('a');
    a.href = `mailto:lars.dehairs@gmail.com?subject=${subject}&body=${body}`;
    a.style.display='none'; document.body.appendChild(a); a.click(); document.body.removeChild(a);
    if(status){ status.textContent='✓ Sent! Thank you'; status.className='ok'; }
    const fb = document.getElementById('p10-fb-text'); if(fb) fb.value='';
    setTimeout(()=>{ if(status) status.textContent=''; }, 6000);
};

/* ================================================================
   SECTION 8 — QUOTE WIDGET SIZE (re-enforce via JS for robustness)
   ================================================================ */
function _p10fixQuoteSize(){
    const style = document.createElement('style');
    style.textContent = `
        #widget-quote .quote-text { font-size:.98rem !important; -webkit-line-clamp:8 !important; line-height:1.72 !important; }
        #widget-quote .quote-author { font-size:.8rem !important; }
        #widget-quote { min-height:140px; }
    `;
    document.head.appendChild(style);
}

/* ================================================================
   SECTION 9 — REDUCED MOTION
   ================================================================ */
function _p10applyMotion(){
    if(_p10lsGet('p10_reduced_motion', false)){
        document.documentElement.classList.add('p10-reduce-motion');
        const s = document.createElement('style');
        s.textContent = '.p10-reduce-motion *, .p10-reduce-motion *::before, .p10-reduce-motion *::after { animation-duration:.01ms !important; transition-duration:.01ms !important; }';
        document.head.appendChild(s);
    }
}

/* ================================================================
   INIT
   ================================================================ */
function _p10init(){
    // 1. Kill KaTeX preview immediately and observe for re-creation
    _p10killKatexPreview();

    // 2. Build settings tab
    _p10buildSettingsTab();

    // 3. Location modal gating for weather widget
    _p10patchWeatherWidget();

    // 4. Delete formula custom modal
    _p10patchFormulaDelete();

    // 5. Formula subject dropdown
    _p10patchFormulaModal();

    // 6. Enhanced formula subject pills
    _p10patchFormulaSubjectBar();

    // 7. Quote size
    _p10fixQuoteSize();

    // 8. Reduced motion
    _p10applyMotion();

    // 9. Re-kill katex every time modal-formula opens
    document.addEventListener('click', e => {
        if(e.target && (e.target.id === 'formula-modal-formula' || e.target.closest('#modal-formula'))){
            setTimeout(_p10killKatexPreview, 100);
        }
    });

    // 10. Watch for formula modal to open (for subject dropdown + preview kill)
    const obs = new MutationObserver(() => {
        const fModal = document.getElementById('modal-formula');
        if(fModal && !fModal.classList.contains('hidden')){
            _p10killKatexPreview();
            _p10patchFormulaModal();
        }
    });
    obs.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['class'] });

    // 11. Render formula subject bar with new icons (after short delay for existing functions to load)
    setTimeout(() => {
        if(typeof window.renderFormulaSubjectBar === 'function') window.renderFormulaSubjectBar();
    }, 1200);


}

if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', () => setTimeout(_p10init, 500));
} else {
    setTimeout(_p10init, 500);
}
})();

(() => {
/* ================================================================
   StudentOS — settings-search-widgets.js
   ================================================================
   FIXES:
   1.  Forum FAB hidden when not on forum tab
   2.  Widget header icons standardised (all Phosphor)
   3.  Formula subject pills → always Math/Physics/Chemistry/
       Biology/Economics/Other (never Dutch school subjects)
   4.  All remaining browser confirm() → custom modal
       (grades-forum-core.js forumDeletePost/Reply, grades-forum-core.js musicDeleteCustom/
        examDelete/ttDeleteSlot)
   5.  Notes sidebar toggle button bigger (CSS + aria-label)

   NEW FEATURES:
   6.  Global search  Ctrl+K  — tasks, notes, formulas, decks, tabs
   7.  Task priority dots (none / low / medium / high)
   8.  Confetti when all daily goals are ticked
   9.  "What's Today" greeting widget
   10. Ideas logged in console for future patches

   INSTALL (after patches10):
   <link rel="stylesheet" href="early-ui.css">
   <script type="module" src="settings-search-widgets.js"></script>
   ================================================================ */

/* ── Tiny helpers ── */
const _p11 = {
    esc : s => { const d=document.createElement('div');d.textContent=s||'';return d.innerHTML; },
    lsG : (k,d) => { try{const v=localStorage.getItem(k);return v!==null?JSON.parse(v):d;}catch{return d;} },
    lsS : (k,v) => { try{localStorage.setItem(k,JSON.stringify(v));}catch{} },
    dbG : (k,d) => window.DB?.get?.(k,d) ?? _p11.lsG(k,d),
    dbS : (k,v) => window.DB?.set?.(k,v) ?? _p11.lsS(k,v),
    toast: (msg,err=false) => {
        const t=document.getElementById('sos-toast'); if(!t)return;
        t.textContent=msg; t.style.background=err?'#ef4444':'';
        t.classList.add('show'); setTimeout(()=>{t.classList.remove('show');t.style.background='';},3400);
    },
};

/* ================================================================
   1. FORUM FAB — body class tracks active tab
   ================================================================ */
function _p11patchTabFab() {
    function _try() {
        if (typeof window.switchTab !== 'function') { setTimeout(_try, 300); return; }
        if (window._p11_tabFabPatched) return;
        window._p11_tabFabPatched = true;
        const _orig = window.switchTab;
        window.switchTab = function(name) {
            _orig(name);
            // Remove all p11-tab-* classes then add the right one
            document.body.className = document.body.className.replace(/\bp11-tab-\S+/g, '').trim();
            document.body.classList.add('p11-tab-' + name);
        };
        // Set initial class based on current active tab
        const active = document.querySelector('.nav-btn.active');
        if (active) {
            const id = active.id?.replace('btn-','') || 'dashboard';
            document.body.classList.add('p11-tab-' + id);
        } else {
            document.body.classList.add('p11-tab-dashboard');
        }
    }
    _try();
}

/* ================================================================
   2. WIDGET HEADER ICONS — standardise Exams to Phosphor
   ================================================================ */
function _p11fixWidgetIcons() {
    // Exams widget: replace fa-graduation-cap with ph-graduation-cap
    // and fa-list-ul with ph-list
    function _fix() {
        const examsH3 = document.querySelector('#widget-exams h3');
        if (examsH3) {
            const oldIcon = examsH3.querySelector('i.fa-solid');
            if (oldIcon && oldIcon.classList.contains('fa-graduation-cap')) {
                oldIcon.className = 'ph ph-graduation-cap';
                oldIcon.style.color = 'var(--accent)';
                oldIcon.style.marginRight = '4px';
            }
        }
        const manageBtn = document.querySelector('.exam-manage-btn i.fa-solid');
        if (manageBtn && manageBtn.classList.contains('fa-list-ul')) {
            manageBtn.className = 'ph ph-list';
        }
        // Also fix the streak fire icon in dashboard header (already fa-solid fa-fire - fine)
        // Mark as done
        window._p11_iconsFixed = true;
    }
    // Try immediately and after a short delay (grades-forum-core.js may inject late)
    setTimeout(_fix, 600);
    setTimeout(_fix, 2000);
}

/* ================================================================
   3. FORMULA SUBJECT PILLS — fixed English list only
   ================================================================ */
const P11_SUBJECTS = [
    { value: 'all',       label: 'All',       icon: 'ph-squares-four',    color: '#6b7280' },
    { value: 'Math',      label: 'Math',       icon: 'ph-math-operations', color: '#3b82f6' },
    { value: 'Physics',   label: 'Physics',    icon: 'ph-atom',            color: '#8b5cf6' },
    { value: 'Chemistry', label: 'Chemistry',  icon: 'ph-flask',           color: '#22c55e' },
    { value: 'Biology',   label: 'Biology',    icon: 'ph-dna',             color: '#f59e0b' },
    { value: 'Economics', label: 'Economics',  icon: 'ph-chart-line-up',   color: '#ec4899' },
    { value: 'Other',     label: 'Other',      icon: 'ph-question',        color: '#6b7280' },
];

// We keep our own subject state so grades-forum-core.js doesn't clobber it
window._p11_fSubj = 'all';

function _p11overrideSubjectBar() {
    function _try() {
        if (typeof window.renderFormulaSubjectBar !== 'function') { setTimeout(_try, 400); return; }
        if (window._p11_subjBarPatched) return;
        window._p11_subjBarPatched = true;

        window.renderFormulaSubjectBar = function() {
            const bar = document.getElementById('formula-subject-bar');
            if (!bar) return;
            const items = _p11.dbG('os_formulas', []);
            const counts = {};
            items.forEach(f => { if (f.subject) counts[f.subject] = (counts[f.subject]||0)+1; });
            const total = items.length;

            bar.innerHTML = P11_SUBJECTS.map(s => {
                const count = s.value === 'all' ? total : (counts[s.value] || 0);
                const active = window._p11_fSubj === s.value;
                return `<button class="formula-pill${active?' active':''}"
                                 data-subj="${s.value}"
                                 onclick="_p11setFormulaSubj('${s.value}')"
                                 style="${active ? '' : `--pill-accent:${s.color}`}">
                    <i class="ph ${s.icon}"></i>
                    ${s.label}
                    ${count > 0 ? `<span style="opacity:.55;font-size:.65rem;margin-left:2px;">${count}</span>` : ''}
                </button>`;
            }).join('');
        };

        // Also patch formulaSetSubject so switching pills still filters cards
        const _origRender = window.renderFormulas;
        window.formulaSetSubject = function(subj) {
            window._p11_fSubj = subj;
            window.renderFormulaSubjectBar();
            // Manually filter by calling the internal render with our subj
            // We patch renderFormulas to respect _p11_fSubj
            _p11renderFormulas();
        };

        // Re-render immediately
        window.renderFormulaSubjectBar();
    }
    _try();
}

window._p11setFormulaSubj = function(subj) {
    window._p11_fSubj = subj;
    window.renderFormulaSubjectBar();
    _p11renderFormulas();
};

function _p11renderFormulas() {
    // Lean on grades-forum-core.js renderFormulas but filter by our subject var
    const list = document.getElementById('formula-list');
    if (!list) return;
    const subj = window._p11_fSubj || 'all';
    const search = window._p11_fSearch || '';
    let items = _p11.dbG('os_formulas', []);
    if (subj !== 'all') items = items.filter(f => f.subject === subj);
    if (search) {
        const q = search.toLowerCase();
        items = items.filter(f => (f.title||'').toLowerCase().includes(q) || (f.formula||'').toLowerCase().includes(q) || (f.note||'').toLowerCase().includes(q));
    }
    if (!items.length) {
        list.innerHTML = `<div class="formula-empty"><i class="fa-solid fa-square-root-alt"></i><p>${search ? 'No results.' : 'No formulas yet — add one or browse the library!'}</p></div>`;
        return;
    }
    const subjects = _p11.dbG('os_subjects', []);
    const subjectColorMap = Object.fromEntries(subjects.map(s => [s.name, s.color]));
    const p11Colors = { Math:'#3b82f6', Physics:'#8b5cf6', Chemistry:'#22c55e', Biology:'#f59e0b', Economics:'#ec4899' };
    list.innerHTML = items.map(f => {
        const color = p11Colors[f.subject] || subjectColorMap[f.subject] || '#6b7280';
        return `<div class="formula-card">
            <div class="formula-card-header">
                <div class="formula-subject-dot" style="background:${color}"></div>
                <span class="formula-card-title">${_p11.esc(f.title)}</span>
                ${f.subject ? `<span class="formula-subject-tag" style="background:${color}22;color:${color}">${_p11.esc(f.subject)}</span>` : ''}
                <div class="formula-card-actions">
                    <button onclick="formulaEdit('${f.id}')" title="Edit"><i class="ph ph-pencil"></i></button>
                    <button onclick="formulaDelete('${f.id}')" title="Delete"><i class="ph ph-trash"></i></button>
                </div>
            </div>
            <div class="formula-body">${_p11.esc(f.formula)}</div>
            ${f.note ? `<div class="formula-note">${_p11.esc(f.note)}</div>` : ''}
        </div>`;
    }).join('');
}
window._p11_fSearch = '';
// Patch formulaSearch to use our renderer
function _p11patchFormulaSearch() {
    function _try() {
        if (typeof window.formulaSearch !== 'function') { setTimeout(_try, 400); return; }
        if (window._p11_searchPatched) return;
        window._p11_searchPatched = true;
        window.formulaSearch = function(q) {
            window._p11_fSearch = q;
            _p11renderFormulas();
        };
    }
    _try();
}

/* ================================================================
   4. PATCH ALL REMAINING browser confirm() WITH CUSTOM MODAL
   ================================================================ */

// Reuse p10confirm if available, else build our own
async function _p11confirm({ title='Are you sure?', desc='This cannot be undone.', okLabel='Delete', iconClass='ph-trash', iconColor='#ef4444' } = {}) {
    // Try p10's confirm first
    if (typeof window._p10confirm === 'function') return window._p10confirm({ title, desc, okLabel, iconClass: 'fa-'+iconClass.replace('ph-',''), iconColor });

    // Fallback: build a minimal confirm modal
    let box = document.getElementById('p11-confirm-fallback');
    if (!box) {
        box = document.createElement('div');
        box.id = 'p11-confirm-fallback';
        box.style.cssText = `position:fixed;inset:0;z-index:810;display:flex;align-items:center;justify-content:center;
            background:rgba(0,0,0,.52);backdrop-filter:blur(6px);opacity:0;transition:opacity .18s;pointer-events:none;`;
        box.innerHTML = `<div style="background:var(--bg-color);border:1px solid rgba(255,255,255,.1);border-radius:20px;
            padding:28px;max-width:340px;width:90%;box-shadow:0 16px 60px rgba(0,0,0,.4);">
            <div id="p11cf-icon" style="width:48px;height:48px;border-radius:14px;background:rgba(239,68,68,.1);
                border:2px solid rgba(239,68,68,.2);display:flex;align-items:center;justify-content:center;
                margin-bottom:14px;font-size:1.2rem;color:#ef4444;"></div>
            <div id="p11cf-title" style="font-size:1rem;font-weight:700;margin-bottom:7px;"></div>
            <div id="p11cf-desc"  style="font-size:.82rem;color:var(--text-muted);line-height:1.6;margin-bottom:20px;"></div>
            <div style="display:flex;justify-content:flex-end;gap:10px;">
                <button id="p11cf-cancel" style="padding:8px 18px;border-radius:10px;background:var(--glass-hover);
                    border:1px solid rgba(255,255,255,.09);color:var(--text-muted);cursor:pointer;font-size:.85rem;font-family:inherit;">Cancel</button>
                <button id="p11cf-ok" style="padding:8px 18px;border-radius:10px;background:rgba(239,68,68,.12);
                    color:#ef4444;border:1px solid rgba(239,68,68,.22);cursor:pointer;font-size:.85rem;font-weight:700;font-family:inherit;"></button>
            </div>
        </div>`;
        document.body.appendChild(box);
    }
    document.getElementById('p11cf-icon').innerHTML = `<i class="ph-bold ${iconClass}"></i>`;
    document.getElementById('p11cf-title').textContent = title;
    document.getElementById('p11cf-desc').textContent  = desc;
    document.getElementById('p11cf-ok').textContent    = okLabel;

    return new Promise(res => {
        box.style.pointerEvents = 'all';
        box.style.opacity = '1';
        const close = (val) => { box.style.opacity='0'; box.style.pointerEvents='none'; res(val); };
        document.getElementById('p11cf-ok').onclick     = () => close(true);
        document.getElementById('p11cf-cancel').onclick = () => close(false);
        box.onclick = e => { if (e.target === box) close(false); };
    });
}
window._p11confirm = _p11confirm;

function _p11patchConfirms() {
    /* ── grades-forum-core.js ── */
    function _patchForum() {
        if (typeof window.forumDeletePost !== 'function') { setTimeout(_patchForum, 400); return; }
        if (window._p11_forumPatched) return;
        window._p11_forumPatched = true;

        const _origDelPost  = window.forumDeletePost;
        const _origDelReply = window.forumDeleteReply;

        window.forumDeletePost = async function(postId) {
            const yes = await _p11confirm({ title:'Delete Post', desc:'This post and all its replies will be permanently deleted.', okLabel:'Delete', iconClass:'ph-trash', iconColor:'#ef4444' });
            if (!yes) return;
            // Call original but stub out confirm so it passes
            const _orig = window.confirm; window.confirm = () => true;
            try { await _origDelPost(postId); } finally { window.confirm = _orig; }
        };

        window.forumDeleteReply = async function(postId, replyId) {
            const yes = await _p11confirm({ title:'Delete Reply', desc:'This reply will be permanently deleted.', okLabel:'Delete', iconClass:'ph-trash', iconColor:'#ef4444' });
            if (!yes) return;
            const _orig = window.confirm; window.confirm = () => true;
            try { await _origDelReply(postId, replyId); } finally { window.confirm = _orig; }
        };
    }
    _patchForum();

    /* ── grades-forum-core.js ── */
    function _patchFeatures() {
        const needed = ['musicDeleteCustom','examDelete','ttDeleteSlot'];
        const allExist = needed.every(fn => typeof window[fn] === 'function');
        if (!allExist) { setTimeout(_patchFeatures, 500); return; }
        if (window._p11_featuresPatched) return;
        window._p11_featuresPatched = true;

        // Music station remove
        const _origMusicDel = window.musicDeleteCustom;
        window.musicDeleteCustom = async function(id) {
            const yes = await _p11confirm({ title:'Remove Station', desc:'This custom station will be removed.', okLabel:'Remove', iconClass:'ph-music-note-slash', iconColor:'#ef4444' });
            if (!yes) return;
            const _orig = window.confirm; window.confirm = () => true;
            try { _origMusicDel(id); } finally { window.confirm = _orig; }
        };

        // Exam delete
        const _origExamDel = window.examDelete;
        window.examDelete = async function(id) {
            const items = _p11.dbG('os_exams', []);
            const exam = items.find(e => e.id === id);
            const name = exam?.title || 'this exam';
            const yes = await _p11confirm({ title:'Delete Exam', desc:`"${name}" will be permanently deleted.`, okLabel:'Delete', iconClass:'ph-trash', iconColor:'#ef4444' });
            if (!yes) return;
            const _orig = window.confirm; window.confirm = () => true;
            try { _origExamDel(id); } finally { window.confirm = _orig; }
        };

        // Timetable slot remove
        const _origTTDel = window.ttDeleteSlot;
        window.ttDeleteSlot = async function() {
            const yes = await _p11confirm({ title:'Remove Slot', desc:'This timetable slot will be removed.', okLabel:'Remove', iconClass:'ph-calendar-x', iconColor:'#ef4444' });
            if (!yes) return;
            const _orig = window.confirm; window.confirm = () => true;
            try { _origTTDel(); } finally { window.confirm = _orig; }
        };
    }
    _patchFeatures();

    /* Also catch any confirm() we may have missed with a global interceptor */
    if (!window._p11_confirmGlobalPatched) {
        window._p11_confirmGlobalPatched = true;
        // We can't make synchronous confirm async, but we can suppress the ugly
        // browser dialog for the few remaining raw calls by scheduling them async
        // Only do this for our known set (already handled above) — don't override global confirm
        // because that would break any legitimate synchronous use
    }
}

/* ================================================================
   5. NOTES SIDEBAR TOGGLE — ensure aria-label for accessibility
   ================================================================ */
function _p11fixNotesSidebarBtn() {
    setTimeout(() => {
        const btn = document.getElementById('notes-sidebar-toggle-btn');
        if (btn) {
            btn.setAttribute('aria-label', 'Toggle sidebar');
            btn.setAttribute('title', 'Toggle Sidebar (Ctrl+\\)');
        }
    }, 800);
}

/* ================================================================
   6. GLOBAL SEARCH  (Ctrl+K)
   ================================================================ */
function _p11buildSearch() {
    if (document.getElementById('p11-search-overlay')) return;

    const overlay = document.createElement('div');
    overlay.id = 'p11-search-overlay';
    overlay.innerHTML = `
        <div id="p11-search-box" role="dialog" aria-label="Global search">
            <div id="p11-search-input-row">
                <i class="ph ph-magnifying-glass"></i>
                <input id="p11-search-input" type="text" placeholder="Search tasks, notes, formulas, decks…"
                       autocomplete="off" spellcheck="false">
                <span id="p11-search-kbd">Esc to close</span>
            </div>
            <div id="p11-search-results"></div>
            <div class="p11-search-footer">
                <span><span class="p11-sf-key">↑↓</span> navigate</span>
                <span><span class="p11-sf-key">Enter</span> open</span>
                <span><span class="p11-sf-key">Esc</span> close</span>
            </div>
        </div>
    `;
    document.body.appendChild(overlay);

    // Close on backdrop click
    overlay.addEventListener('click', e => { if (e.target === overlay) _p11closeSearch(); });

    const input = document.getElementById('p11-search-input');
    input.addEventListener('input', () => (window._p11doSearch || _p11doSearch)(input.value));
    input.addEventListener('keydown', e => {
        if (e.key === 'Escape') { _p11closeSearch(); return; }
        if (e.key === 'ArrowDown') { _p11searchMove(1); e.preventDefault(); }
        if (e.key === 'ArrowUp')   { _p11searchMove(-1); e.preventDefault(); }
        if (e.key === 'Enter')     { _p11searchConfirm(); }
    });

    // Inject search trigger button into dashboard header area
    const dashHeader = document.querySelector('#view-dashboard header');
    if (dashHeader && !document.getElementById('p11-search-trigger')) {
        const btn = document.createElement('button');
        btn.id = 'p11-search-trigger';
        btn.innerHTML = '<i class="ph ph-magnifying-glass"></i> Search <kbd>Ctrl K</kbd>';
        btn.onclick = _p11openSearch;
        dashHeader.appendChild(btn);
    }
}

window._p11openSearch = function() {
    _p11buildSearch();
    const overlay = document.getElementById('p11-search-overlay');
    const input   = document.getElementById('p11-search-input');
    overlay.classList.add('show');
    setTimeout(() => input?.focus(), 80);
    _p11doSearch('');
};

window._p11closeSearch = function() {
    const overlay = document.getElementById('p11-search-overlay');
    overlay?.classList.remove('show');
    /* Clear the search bar so it's fresh on next open */
    const input = document.getElementById('p11-search-input');
    if (input) input.value = '';
};

let _p11_selIdx = -1;

function _p11doSearch(q) {
    _p11_selIdx = -1;
    const results = document.getElementById('p11-search-results');
    if (!results) return;

    const items = _p11collectSearchItems();
    const query = q.trim().toLowerCase();

    // Quick navigation shortcuts (no query needed)
    const tabs = [
        { label:'Dashboard',   icon:'ph-squares-four',      color:'#3b82f6', action:()=>switchTab('dashboard') },
        { label:'Tasks',       icon:'ph-check-circle',      color:'#22c55e', action:()=>switchTab('tasks') },
        { label:'Calendar',    icon:'ph-calendar-blank',    color:'#ec4899', action:()=>switchTab('calendar') },
        { label:'Notes',       icon:'ph-notebook',          color:'#f59e0b', action:()=>switchTab('notes') },
        { label:'Whiteboard',  icon:'ph-pencil-simple',     color:'#8b5cf6', action:()=>switchTab('whiteboard') },
        { label:'Cards',       icon:'ph-cards',             color:'#ec4899', action:()=>switchTab('cards') },
        { label:'Grades',      icon:'ph-chart-bar',         color:'#14b8a6', action:()=>switchTab('grades') },
        { label:'Calculator',  icon:'ph-calculator',        color:'#6b7280', action:()=>switchTab('calc') },
        { label:'Focus Timer', icon:'ph-timer',             color:'#f97316', action:()=>switchTab('focus') },
        { label:'Music',       icon:'ph-music-note',        color:'#8b5cf6', action:()=>switchTab('music') },
        { label:'Formulas',    icon:'ph-math-operations',   color:'#8b5cf6', action:()=>switchTab('formulas') },
        { label:'Forum',       icon:'ph-chats-teardrop',    color:'#3b82f6', action:()=>switchTab('forum') },
        { label:'Routine',     icon:'ph-calendar-check',    color:'#22c55e', action:()=>switchTab('routine') },
        { label:'Attendance',  icon:'ph-user-check',        color:'#14b8a6', action:()=>switchTab('attendance') },
        { label:'Worksheet',   icon:'ph-stack',             color:'#f59e0b', action:()=>switchTab('worksheet') },
        { label:'Settings',    icon:'ph-gear',              color:'#6b7280', action:()=>{ if(typeof switchTab==='function') switchTab('settings'); } },
    ];

    const matchTabs = !query ? tabs : tabs.filter(t => t.label.toLowerCase().includes(query));
    const matchItems = !query ? [] : items.filter(it => {
        const combined = ((it.title||'') + ' ' + (it.sub||'')).toLowerCase();
        return combined.includes(query);
    }).slice(0, 12);

    if (!query && !matchItems.length && !matchTabs.length) {
        results.innerHTML = `<div class="p11-search-empty"><i class="ph ph-magnifying-glass"></i><span>Start typing to search…</span></div>`;
        return;
    }
    if (query && !matchItems.length && !matchTabs.length) {
        results.innerHTML = `<div class="p11-search-empty"><i class="ph ph-smiley-sad"></i><span>No results for "<strong>${_p11.esc(q)}</strong>"</span></div>`;
        return;
    }

    /* Store tab actions for onclick access */
    window._p11_tabActions = matchTabs.map(t => t.action);

    function highlight(text, q) {
        if (!q) return _p11.esc(text);
        const idx = text.toLowerCase().indexOf(q.toLowerCase());
        if (idx < 0) return _p11.esc(text);
        return _p11.esc(text.slice(0, idx)) + `<mark class="p11-result-mark">${_p11.esc(text.slice(idx, idx+q.length))}</mark>` + _p11.esc(text.slice(idx+q.length));
    }

    let html = '';

    if (matchTabs.length) {
        html += `<div class="p11-result-group-lbl">${query ? 'Pages' : 'Quick Navigation'}</div>`;
        html += matchTabs.map((t,i) => `
            <div class="p11-result-item" data-idx="${i}" onclick="if(window._p11_tabActions&&window._p11_tabActions[${i}])window._p11_tabActions[${i}]();_p11closeSearch()">
                <div class="p11-result-icon" style="background:${t.color}22;color:${t.color}">
                    <i class="ph ${t.icon}"></i>
                </div>
                <div class="p11-result-text">
                    <div class="p11-result-title">${t.label}</div>
                </div>
                <i class="ph ph-arrow-right p11-result-arrow"></i>
            </div>`).join('');
    }

    if (matchItems.length) {
        // Group by type
        const groups = {};
        matchItems.forEach(it => { (groups[it.type]=[...groups[it.type]||[]]).push(it); });
        // Actually: just collect in order
        const grouped = {};
        matchItems.forEach(it => { if(!grouped[it.type]) grouped[it.type]=[]; grouped[it.type].push(it); });
        const typeLabels = { task:'Tasks', note:'Notes', formula:'Formulas', deck:'Flashcard Decks', card:'Flashcards' };
        let globalIdx = matchTabs.length;
        Object.entries(grouped).forEach(([type, grpItems]) => {
            html += `<div class="p11-result-group-lbl">${typeLabels[type] || type}</div>`;
            html += grpItems.map(it => {
                const gi = globalIdx++;
                return `<div class="p11-result-item" data-idx="${gi}" onclick="_p11searchOpen(${JSON.stringify(it).replace(/"/g,'&quot;')});_p11closeSearch()">
                    <div class="p11-result-icon" style="background:${it.color}22;color:${it.color}">
                        <i class="ph ${it.icon}"></i>
                    </div>
                    <div class="p11-result-text">
                        <div class="p11-result-title">${highlight(it.title, q)}</div>
                        ${it.sub ? `<div class="p11-result-sub">${_p11.esc(it.sub)}</div>` : ''}
                    </div>
                    <i class="ph ph-arrow-right p11-result-arrow"></i>
                </div>`;
            }).join('');
        });
    }

    results.innerHTML = html;
}

function _p11collectSearchItems() {
    const items = [];
    // Tasks
    try {
        const tasks = _p11.dbG('os_tasks', []);
        tasks.forEach(t => items.push({ type:'task', title:t.text||t.title||'Task', sub:t.date||'', icon:'ph-check-circle', color:'#22c55e', action:()=>switchTab('tasks') }));
    } catch{}
    // Notes
    try {
        const notes = _p11.dbG('os_notes', []);
        notes.forEach(n => items.push({ type:'note', title:n.title||'Untitled Note', sub:(n.body||'').replace(/<[^>]+>/g,'').slice(0,60), icon:'ph-notebook', color:'#f59e0b', id:n.id, action:()=>{ switchTab('notes'); setTimeout(()=>{ if(typeof loadNote==='function') loadNote(n.id); },200); } }));
    } catch{}
    // Formulas
    try {
        const formulas = _p11.dbG('os_formulas', []);
        formulas.forEach(f => items.push({ type:'formula', title:f.title||'Formula', sub:f.formula||'', icon:'ph-math-operations', color:'#8b5cf6', action:()=>switchTab('formulas') }));
    } catch{}
    // Decks
    try {
        const decks = _p11.dbG('os_decks', []);
        decks.forEach(d => items.push({ type:'deck', title:d.name||'Deck', sub:`${d.cards?.length||0} cards`, icon:'ph-cards', color:'#ec4899', action:()=>{ switchTab('cards'); } }));
    } catch{}
    return items;
}

window._p11searchOpen = function(item) {
    if (item && typeof item.action === 'function') item.action();
    else if (typeof switchTab === 'function') switchTab('dashboard');
};

function _p11searchMove(dir) {
    const items = document.querySelectorAll('.p11-result-item');
    if (!items.length) return;
    items[_p11_selIdx]?.classList.remove('selected');
    _p11_selIdx = Math.max(0, Math.min(items.length-1, _p11_selIdx + dir));
    items[_p11_selIdx]?.classList.add('selected');
    items[_p11_selIdx]?.scrollIntoView({ block:'nearest' });
}
function _p11searchConfirm() {
    const sel = document.querySelector('.p11-result-item.selected');
    if (sel) { sel.click(); return; }
    // If nothing selected, click first result
    document.querySelector('.p11-result-item')?.click();
}

// Global keyboard shortcut
document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        const overlay = document.getElementById('p11-search-overlay');
        if (overlay?.classList.contains('show')) _p11closeSearch();
        else _p11openSearch();
    }
    if (e.key === 'Escape') {
        const overlay = document.getElementById('p11-search-overlay');
        if (overlay?.classList.contains('show')) { _p11closeSearch(); }
    }
});

/* ================================================================
   7. TASK PRIORITY DOTS
   ================================================================ */
const P11_PRIORITIES = ['none','low','medium','high'];
const P11_PRIO_COLORS = { none:'rgba(255,255,255,.15)', low:'#22c55e', medium:'#f59e0b', high:'#ef4444' };
const P11_PRIO_LABELS = { none:'No priority', low:'Low', medium:'Medium', high:'High' };

function _p11getTaskPriorities() { return _p11.lsG('p11_task_priorities', {}); }
function _p11setTaskPriority(taskId, prio) {
    const p = _p11getTaskPriorities();
    if (prio === 'none') delete p[taskId]; else p[taskId] = prio;
    _p11.lsS('p11_task_priorities', p);
}

// We inject priority dots into the task list by patching the render
function _p11patchTaskRender() {
    function _try() {
        if (typeof window.renderTasks !== 'function') { setTimeout(_try, 500); return; }
        if (window._p11_taskRenderPatched) return;
        window._p11_taskRenderPatched = true;
        const _orig = window.renderTasks;
        window.renderTasks = function(...args) {
            _orig(...args);
            setTimeout(_p11injectPriorityDots, 30);
        };
        setTimeout(_p11injectPriorityDots, 800);
    }
    _try();
}

function _p11injectPriorityDots() {
    const priorities = _p11getTaskPriorities();
    document.querySelectorAll('.task-item[data-id]').forEach(row => {
        const id = row.dataset.id;
        if (!id || row.dataset.prioInjected) return;
        row.dataset.prioInjected = 'true';
        const prio = priorities[id] || 'none';
        const dot = document.createElement('div');
        dot.className = 'p11-task-priority';
        dot.dataset.p = prio;
        dot.title = P11_PRIO_LABELS[prio];
        dot.style.position = 'relative';
        dot.addEventListener('click', e => { e.stopPropagation(); _p11showPriorityPicker(dot, id); });
        // Insert before the checkbox or at the start
        const checkbox = row.querySelector('input[type="checkbox"]');
        if (checkbox) checkbox.parentNode.insertBefore(dot, checkbox);
        else row.insertBefore(dot, row.firstChild);
    });
}

let _p11_prioPopup = null;
function _p11showPriorityPicker(anchor, taskId) {
    // Remove existing popup
    _p11_prioPopup?.remove();
    const popup = document.createElement('div');
    popup.className = 'p11-priority-popup';
    _p11_prioPopup = popup;

    P11_PRIORITIES.forEach(p => {
        const opt = document.createElement('div');
        opt.className = 'p11-pp-opt';
        opt.innerHTML = `<div class="p11-pp-dot" style="background:${P11_PRIO_COLORS[p]};${p==='none'?'border:2px solid rgba(255,255,255,.25)':''}"></div>${P11_PRIO_LABELS[p]}`;
        opt.addEventListener('click', e => {
            e.stopPropagation();
            _p11setTaskPriority(taskId, p);
            anchor.dataset.p = p;
            anchor.title = P11_PRIO_LABELS[p];
            popup.remove();
        });
        popup.appendChild(opt);
    });

    const rect = anchor.getBoundingClientRect();
    popup.style.cssText = `position:fixed;top:${rect.bottom+6}px;left:${rect.left}px;z-index:500;`;
    document.body.appendChild(popup);
    setTimeout(() => document.addEventListener('click', () => popup.remove(), { once: true }), 10);
}

/* ================================================================
   8. CONFETTI on all daily goals complete
   ================================================================ */
function _p11buildConfettiCanvas() {
    if (document.getElementById('p11-confetti-canvas')) return;
    const canvas = document.createElement('canvas');
    canvas.id = 'p11-confetti-canvas';
    document.body.appendChild(canvas);
}

window._p11fireConfetti = function() {
    _p11buildConfettiCanvas();
    const canvas = document.getElementById('p11-confetti-canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#3b82f6';
    const colors = [accent, '#22c55e', '#f59e0b', '#ec4899', '#8b5cf6', '#fff'];
    const pieces = Array.from({ length: 120 }, () => ({
        x: Math.random() * canvas.width,
        y: -20,
        r: Math.random() * 7 + 3,
        d: Math.random() * 4 + 1,
        color: colors[Math.floor(Math.random() * colors.length)],
        tilt: Math.random() * 10 - 5,
        tiltAngle: 0,
        tiltSpeed: Math.random() * .12 + .05,
        vx: Math.random() * 3 - 1.5,
    }));

    let frame = 0;
    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        pieces.forEach(p => {
            ctx.beginPath();
            ctx.fillStyle = p.color;
            ctx.ellipse(p.x, p.y, p.r, p.r * 0.5, p.tiltAngle, 0, Math.PI * 2);
            ctx.fill();
            p.y += p.d; p.x += p.vx;
            p.tiltAngle += p.tiltSpeed;
            if (p.y > canvas.height + 20) { p.y = -20; p.x = Math.random() * canvas.width; }
        });
        frame++;
        if (frame < 180) requestAnimationFrame(draw);
        else { ctx.clearRect(0,0,canvas.width,canvas.height); }
    }
    draw();
};

function _p11patchGoalCompletion() {
    // Watch the goals container for all checkboxes being checked
    function _try() {
        const goalsContainer = document.getElementById('goals-container');
        if (!goalsContainer) { setTimeout(_try, 800); return; }
        let _lastFired = 0;
        const obs = new MutationObserver(() => {
            const boxes = goalsContainer.querySelectorAll('input[type="checkbox"]');
            if (!boxes.length) return;
            const allDone = [...boxes].every(b => b.checked);
            if (allDone && Date.now() - _lastFired > 5000) {
                _lastFired = Date.now();
                window._p11fireConfetti();
                _p11.toast('All goals done for today!');
            }
        });
        obs.observe(goalsContainer, { subtree: true, attributes: true, attributeFilter: ['checked'], childList: true });
    }
    _try();
}

/* ================================================================
   9. "WHAT'S TODAY" GREETING WIDGET
   ================================================================ */
function _p11injectTodayWidget() {
    if (document.getElementById('widget-today')) return;
    const grid = document.getElementById('widgets-grid');
    if (!grid) return;

    const widget = document.createElement('div');
    widget.className = 'col-span-2 min-card p-5 flex flex-col widget-item';
    widget.id = 'widget-today';
    widget.draggable = true;
    widget.innerHTML = `
        <div class="flex items-center justify-between mb-3">
            <h3 class="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest">
                <i class="ph ph-sun-horizon" style="color:var(--accent);margin-right:4px;"></i> Today
            </h3>
            <span id="p11-today-date" style="font-size:.72rem;color:var(--text-muted);"></span>
        </div>
        <div class="p11-today-greeting" id="p11-today-greeting">Good morning!</div>
        <div class="p11-today-chips" id="p11-today-chips"></div>
    `;
    // Insert as first child of grid
    grid.insertBefore(widget, grid.firstChild);
    _p11updateTodayWidget();
}

function _p11updateTodayWidget() {
    const greet  = document.getElementById('p11-today-greeting');
    const chips  = document.getElementById('p11-today-chips');
    const dateEl = document.getElementById('p11-today-date');
    if (!greet) return;

    const now  = new Date();
    const hour = now.getHours();
    const name = (document.getElementById('profile-name-input')?.value || '').trim();
    const tod  = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
    const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

    greet.innerHTML = `Good ${tod}${name ? `, <strong>${_p11.esc(name)}</strong>` : ''}! Let's make today count. <i class="fa-solid fa-dumbbell"></i> `;
    if (dateEl) dateEl.textContent = `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;

    // Build chips from data
    const chipData = [];
    try {
        const tasks = _p11.dbG('os_tasks', []);
        const today = now.toISOString().slice(0,10);
        const dueTasks = tasks.filter(t => !t.done && (t.date === today || !t.date));
        if (dueTasks.length) chipData.push({ icon:'ph-check-circle', label:`${dueTasks.length} task${dueTasks.length>1?'s':''}`, color:'#22c55e' });
    } catch{}
    try {
        const exams = _p11.dbG('os_exams', []);
        const soon  = exams.filter(e => {
            const d = new Date(e.date); d.setHours(0,0,0,0);
            const diff = Math.ceil((d-now)/86400000);
            return diff >= 0 && diff <= 7;
        });
        if (soon.length) chipData.push({ icon:'ph-graduation-cap', label:`${soon.length} exam${soon.length>1?'s':''} this week`, color:'#ef4444' });
    } catch{}
    try {
        const habits = JSON.parse(localStorage.getItem('p9_habits')||'[]');
        const todayStr = now.toISOString().slice(0,10);
        if (!habits.includes(todayStr)) chipData.push({ icon:'ph-flame', label:'Study habit not marked yet', color:'#f59e0b' });
    } catch{}
    // Motivational if nothing
    if (!chipData.length) chipData.push({ icon:'ph-star', label:'Clear schedule — time to get ahead!', color:getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#3b82f6' });

    if (chips) chips.innerHTML = chipData.map(c =>
        `<div class="p11-today-chip" style="color:${c.color};background:${c.color}18;border-color:${c.color}28;">
            <i class="ph ${c.icon}"></i> ${_p11.esc(c.label)}
        </div>`
    ).join('');
}

// Refresh the today widget whenever dashboard is shown
function _p11patchDashboardRefresh() {
    function _try() {
        if (typeof window.switchTab !== 'function') { setTimeout(_try, 300); return; }
        if (window._p11_dashRefreshPatched) return;
        window._p11_dashRefreshPatched = true;
        const _orig = window.switchTab;
        window.switchTab = function(name) {
            _orig(name);
            if (name === 'dashboard') setTimeout(_p11updateTodayWidget, 100);
        };
    }
    _try();
}

/* ================================================================
   INIT
   ================================================================ */
function _p11init() {
    _p11patchTabFab();
    _p11fixWidgetIcons();
    _p11overrideSubjectBar();
    _p11patchFormulaSearch();
    _p11patchConfirms();
    _p11fixNotesSidebarBtn();
    _p11buildSearch();
    _p11patchTaskRender();
    _p11patchGoalCompletion();
    _p11patchDashboardRefresh();

    // Today widget — inject after dashboard widgets exist
    setTimeout(_p11injectTodayWidget, 700);
    setTimeout(_p11updateTodayWidget, 1200);

    // Re-render formula bar once grades-forum-core.js is done loading
    setTimeout(() => {
        if (typeof window.renderFormulaSubjectBar === 'function') window.renderFormulaSubjectBar();
    }, 1500);

    // Refresh priority dots every time tasks re-render
    setTimeout(_p11injectPriorityDots, 1500);


}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(_p11init, 500));
} else {
    setTimeout(_p11init, 500);
}
})();

(() => {
/* ================================================================
   StudentOS — settings-search-widgets.js
   ================================================================
   FIXES:
   1. Formula subject pills — MutationObserver intercept (the only
      reliable fix since renderFormulaSubjectBar is a private closure
      inside grades-forum-core.js that we cannot override on window)
   2. Dashboard drag & drop — re-bind listeners whenever new widget-
      items are added (fixes weather/quote/habits/today widgets)
   3. Search moved to sidebar (magnifying glass nav button)
   4. Hide the p11 dashboard header search trigger

   NEW SETTINGS (injected into the p10 settings tab):
   5. Personalisation page — custom greeting, clock 12/24h,
      hide clock, dashboard layout density, status message,
      confetti on task complete, card border radius slider,
      custom CSS textarea, sidebar accent, hide streak pill
   ================================================================ */

/* ── Helpers ── */
const _p12 = {
    lsG: (k, d) => { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch { return d; } },
    lsS: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
    dbG: (k, d) => window.DB?.get?.(k, d) ?? (() => { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch { return d; } })(),
    dbS: (k, v) => { if (window.DB?.set) window.DB.set(k, v); else { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } },
};

/* ================================================================
   1. FORMULA SUBJECT PILLS — MutationObserver intercept
   grades-forum-core.js renders the bar from os_subjects (school grades).
   We watch the DOM and immediately replace the pills each time.
   ================================================================ */
const P12_SUBJECTS = [
    { id: 'all',       name: 'All',        icon: 'ph-squares-four',    color: '#6b7280' },
    { id: 'Math',      name: 'Math',        icon: 'ph-math-operations', color: '#3b82f6' },
    { id: 'Physics',   name: 'Physics',     icon: 'ph-atom',            color: '#8b5cf6' },
    { id: 'Chemistry', name: 'Chemistry',   icon: 'ph-flask',           color: '#22c55e' },
    { id: 'Biology',   name: 'Biology',     icon: 'ph-dna',             color: '#f59e0b' },
    { id: 'Economics', name: 'Economics',   icon: 'ph-chart-line-up',   color: '#ec4899' },
    { id: 'Other',     name: 'Other',       icon: 'ph-question',        color: '#6b7280' },
];

// Track active subject ourselves — independent of grades-forum-core.js _fSubject
window._p12_activeSubj = 'all';
// Flag to prevent feedback loop when we write to the bar
let _p12_barWriting = false;
let _p12_subjectBarObs = null;

function _p12buildSubjectBar(bar) {
    const items = _p12.dbG('os_formulas', []);
    const counts = {};
    items.forEach(f => { if (f.subject) counts[f.subject] = (counts[f.subject] || 0) + 1; });

    if (_p12_subjectBarObs) _p12_subjectBarObs.disconnect();
    bar.innerHTML = P12_SUBJECTS.map(s => {
        const active = window._p12_activeSubj === s.id;
        const count  = s.id === 'all' ? items.length : (counts[s.id] || 0);
        return `<button class="formula-pill${active ? ' active' : ''}"
                         data-subj="${s.id}"
                         onclick="_p12setSubj('${s.id}')"
                         style="${active ? '' : `--pill-c:${s.color}`}">
            <i class="ph ${s.icon}" style="${active ? '' : `color:${s.color}`}"></i>
            ${s.name}${count > 0 ? `<span style="opacity:.55;font-size:.64rem;margin-left:2px;">${count}</span>` : ''}
        </button>`;
    }).join('');
    if (_p12_subjectBarObs) _p12_subjectBarObs.observe(bar, { childList: true });
}

window._p12setSubj = function(subj) {
    window._p12_activeSubj = subj;
    // Rebuild bar (controlled)
    const bar = document.getElementById('formula-subject-bar');
    if (bar) _p12buildSubjectBar(bar);
    // Filter formula list — call grades-forum-core.js formulaSetSubject which sets
    // its internal _fSubject and calls renderFormulas()
    if (typeof window.formulaSetSubject === 'function') {
        window.formulaSetSubject(subj);
    } else if (typeof window.renderFormulas === 'function') {
        window.renderFormulas();
    }
    // After grades-forum-core.js re-renders the bar (which we now intercept), rebuild
    setTimeout(() => {
        const b = document.getElementById('formula-subject-bar');
        if (b) _p12buildSubjectBar(b);
    }, 20);
};

function _p12watchSubjectBar() {
    function _attach() {
        const bar = document.getElementById('formula-subject-bar');
        if (!bar) { setTimeout(_attach, 400); return; }

        // Initial build
        _p12buildSubjectBar(bar);

        _p12_subjectBarObs = new MutationObserver(() => {
            _p12buildSubjectBar(bar);
        });
        _p12_subjectBarObs.observe(bar, { childList: true });
    }
    _attach();

    // Also patch formulaSetSubject to keep our bar in sync
    function _patchFSS() {
        if (typeof window.formulaSetSubject !== 'function') { setTimeout(_patchFSS, 400); return; }
        if (window._p12_fssPatch) return;
        window._p12_fssPatch = true;
        const _orig = window.formulaSetSubject;
        window.formulaSetSubject = function(subj) {
            // Update our state to stay in sync when called externally
            window._p12_activeSubj = subj;
            _orig(subj);
            // Re-impose our bar after grades-forum-core.js renders it
            setTimeout(() => {
                const b = document.getElementById('formula-subject-bar');
                if (b) _p12buildSubjectBar(b);
            }, 15);
        };
    }
    _patchFSS();

    // Also hook initFormulas which is called when the formulas tab opens
    function _patchInit() {
        if (typeof window.initFormulas !== 'function') { setTimeout(_patchInit, 400); return; }
        if (window._p12_initPatch) return;
        window._p12_initPatch = true;
        const _orig = window.initFormulas;
        window.initFormulas = function() {
            _orig();
            setTimeout(() => {
                const b = document.getElementById('formula-subject-bar');
                if (b) _p12buildSubjectBar(b);
            }, 20);
        };
    }
    _patchInit();
}

/* ================================================================
   2. DRAG & DROP — re-bind to all .widget-item including late ones
   ================================================================ */
let _p12_dragSrc = null;

function _p12bindDrag(widget) {
    if (widget.dataset.p12drag) return; // already bound
    widget.dataset.p12drag = '1';
    widget.draggable = true;

    widget.addEventListener('dragstart', function(e) {
        _p12_dragSrc = this;
        this.classList.add('widget-dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', this.id || '');
    });
    widget.addEventListener('dragend', function() {
        this.classList.remove('widget-dragging');
        document.querySelectorAll('.widget-item').forEach(x => x.classList.remove('widget-drag-over'));
        _p12_dragSrc = null;
        _p12saveWidgetOrder();
    });
    widget.addEventListener('dragover', function(e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        this.classList.add('widget-drag-over');
    });
    widget.addEventListener('dragleave', function() {
        this.classList.remove('widget-drag-over');
    });
    widget.addEventListener('drop', function(e) {
        e.preventDefault();
        this.classList.remove('widget-drag-over');
        if (!_p12_dragSrc || _p12_dragSrc === this) return;
        const grid = this.parentNode;
        const els  = Array.from(grid.children);
        const si   = els.indexOf(_p12_dragSrc);
        const ti   = els.indexOf(this);
        if (si < ti) grid.insertBefore(_p12_dragSrc, this.nextSibling);
        else         grid.insertBefore(_p12_dragSrc, this);
        _p12saveWidgetOrder();
    });
}

function _p12bindAllWidgets() {
    document.querySelectorAll('.widget-item').forEach(_p12bindDrag);
}

function _p12saveWidgetOrder() {
    const grid = document.getElementById('widgets-grid');
    if (!grid) return;
    const order = Array.from(grid.children)
        .map(el => el.id)
        .filter(Boolean);
    _p12.lsS('p12_widget_order', order);
}

function _p12restoreWidgetOrder() {
    const order = _p12.lsG('p12_widget_order', null);
    if (!order || !order.length) return;
    const grid = document.getElementById('widgets-grid');
    if (!grid) return;
    order.forEach(id => {
        const el = document.getElementById(id);
        if (el && el.parentNode === grid) grid.appendChild(el);
    });
}

function _p12watchNewWidgets() {
    const grid = document.getElementById('widgets-grid');
    if (!grid) { setTimeout(_p12watchNewWidgets, 400); return; }
    // Bind existing
    _p12bindAllWidgets();
    // Watch for new ones
    const obs = new MutationObserver(() => _p12bindAllWidgets());
    obs.observe(grid, { childList: true });
}

/* ================================================================
   3. SIDEBAR SEARCH BUTTON
   ================================================================ */
function _p12injectSidebarSearch() {
    if (document.getElementById('p12-nav-search')) return;
    // Find sidebar nav top section (right below profile button)
    const profileWrap = document.querySelector('nav .mb-8');
    if (!profileWrap) return;

    const btn = document.createElement('button');
    btn.id = 'p12-nav-search';
    btn.title = 'Search';
    btn.innerHTML = '<i class="ph ph-magnifying-glass" style="font-size:1.2rem;"></i>';
    btn.onclick = () => {
        if (typeof window._p11openSearch === 'function') window._p11openSearch();
        else {
            // Fallback: dispatch Ctrl+K
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
        }
    };

    // Insert right after the profile wrap (above nav buttons)
    const navBtnsDiv = profileWrap.nextElementSibling;
    profileWrap.parentNode.insertBefore(btn, navBtnsDiv);
    // Small gap
    btn.style.marginBottom = '4px';
}

/* ================================================================
   4. MORE SETTINGS — inject "Personalise" page into p10 settings tab
   ================================================================ */
function _p12injectPersonaliseSettings() {
    // Wait for p10's settings tab to be built
    function _try() {
        const sidebar  = document.getElementById('p10-stab-sidebar');
        const content  = document.getElementById('p10-stab-content');
        if (!sidebar || !content) { setTimeout(_try, 600); return; }
        if (document.getElementById('p10-page-personalise')) return; // already done

        // Add nav button to sidebar
        const signOutBtn = sidebar.querySelector('[onclick*="logOut"]')?.parentElement;
        const navBtn = document.createElement('button');
        navBtn.className = 'p10-stab-nav-btn';
        navBtn.dataset.page = 'personalise';
        navBtn.setAttribute('onclick', "_p10switchSettingsPage('personalise')");
        navBtn.innerHTML = '<i class="fa-solid fa-sliders"></i> Personalise';
        if (signOutBtn) sidebar.insertBefore(navBtn, signOutBtn);
        else sidebar.appendChild(navBtn);

        // Build the page
        const page = document.createElement('div');
        page.className = 'p10-s-page';
        page.id = 'p10-page-personalise';
        page.innerHTML = _p12personalisePageHTML();
        content.appendChild(page);

        // Load saved values
        _p12syncPersonaliseValues();
    }
    _try();
}

function _p12personalisePageHTML() {
    return `
    <div class="p10-page-title">Personalise <span>Your Space</span></div>

    <div class="p10-section">
        <div class="p10-section-title">Dashboard</div>
        <div class="p10-row">
            <div><div class="p10-row-lbl">Custom Greeting Name</div><div class="p10-row-sub">Shown in "Good morning, …" (leave blank to use profile name)</div></div>
            <input id="p12-greeting-name" type="text" class="p10-input" placeholder="e.g. Lars"
                   style="width:140px;text-align:right;"
                   oninput="_p12applyGreetingName(this.value)">
        </div>
        <div class="p10-row">
            <div><div class="p10-row-lbl">Custom Status Message</div><div class="p10-row-sub">Replaces "Ready to learn"</div></div>
            <input id="p12-status-msg" type="text" class="p10-input" placeholder="e.g. Locked in"
                   style="width:160px;text-align:right;"
                   oninput="_p12applyStatusMsg(this.value)">
        </div>
        <div class="p10-row">
            <div><div class="p10-row-lbl">Clock Format</div></div>
            <select id="p12-clock-fmt" class="p10-select" onchange="_p12applyClockFormat(this.value)">
                <option value="24">24-hour (19:32)</option>
                <option value="12">12-hour (7:32 PM)</option>
            </select>
        </div>
        <div class="p10-row">
            <div><div class="p10-row-lbl">Hide Clock</div><div class="p10-row-sub">Show only greeting & date</div></div>
            <div id="p12-hide-clock-toggle" class="p10-toggle" onclick="_p12toggleHideClock()"></div>
        </div>
        <div class="p10-row">
            <div><div class="p10-row-lbl">Hide Streak Pill</div><div class="p10-row-sub">Remove the streak counter from dashboard</div></div>
            <div id="p12-hide-streak-toggle" class="p10-toggle" onclick="_p12toggleHideStreak()"></div>
        </div>
    </div>

    <div class="p10-section">
        <div class="p10-section-title">Style</div>
        <div class="p10-row">
            <div><div class="p10-row-lbl">Card Border Radius</div><div class="p10-row-sub">Roundness of all cards and panels</div></div>
            <div style="display:flex;align-items:center;gap:10px;">
                <input type="range" id="p12-radius-range" min="8" max="28" value="20" step="2"
                       oninput="_p12applyRadius(this.value);document.getElementById('p12-radius-val').textContent=this.value+'px'"
                       style="width:100px;accent-color:var(--accent);">
                <span id="p12-radius-val" style="font-size:.78rem;color:var(--text-muted);width:32px;">20px</span>
            </div>
        </div>
        <div class="p10-row">
            <div><div class="p10-row-lbl">Sidebar Position</div></div>
            <select id="p12-sidebar-pos" class="p10-select" onchange="_p12applySidebarPos(this.value)">
                <option value="left">Left (default)</option>
                <option value="right">Right</option>
            </select>
        </div>
        <div class="p10-row">
            <div><div class="p10-row-lbl">Nav Icon Size</div></div>
            <select id="p12-nav-size" class="p10-select" onchange="_p12applyNavSize(this.value)">
                <option value="sm">Small (40px)</option>
                <option value="md">Medium (44px)</option>
                <option value="lg">Large (50px)</option>
            </select>
        </div>
        <div class="p10-row">
            <div><div class="p10-row-lbl">Widget Gap</div><div class="p10-row-sub">Space between dashboard widgets</div></div>
            <select id="p12-widget-gap" class="p10-select" onchange="_p12applyWidgetGap(this.value)">
                <option value="tight">Tight (8px)</option>
                <option value="normal">Normal (16px)</option>
                <option value="relaxed">Relaxed (24px)</option>
            </select>
        </div>
    </div>

    <div class="p10-section">
        <div class="p10-section-title">Behaviour</div>
        <div class="p10-row">
            <div><div class="p10-row-lbl">Confetti on Task Complete</div><div class="p10-row-sub"><i class="fa-solid fa-champagne-glasses"></i> Celebrate when you finish a task</div></div>
            <div id="p12-confetti-task-toggle" class="p10-toggle" onclick="_p12toggleTaskConfetti()"></div>
        </div>
        <div class="p10-row">
            <div><div class="p10-row-lbl">Confirm Before Deleting Tasks</div><div class="p10-row-sub">Show a modal before removing a task</div></div>
            <div id="p12-confirm-task-toggle" class="p10-toggle" onclick="_p12toggleConfirmTask()"></div>
        </div>
        <div class="p10-row">
            <div><div class="p10-row-lbl">Auto-save Notes</div><div class="p10-row-sub">Save automatically while you type</div></div>
            <div id="p12-autosave-toggle" class="p10-toggle on" onclick="_p12toggleAutosave()"></div>
        </div>
    </div>

    <div class="p10-section" style="padding-bottom:16px;">
        <div class="p10-section-title">Custom CSS</div>
        <div style="padding:10px 0 4px;">
            <div style="font-size:.78rem;color:var(--text-muted);margin-bottom:10px;line-height:1.6;">
                Write any CSS to further customise StudentOS. Applied instantly.
            </div>
            <textarea class="p12-custom-css-area" id="p12-custom-css"
                      placeholder="/* e.g. */&#10;.min-card { border-radius: 8px !important; }&#10;#clock-time { font-style: italic; }"
                      oninput="_p12applyCustomCSS(this.value)"></textarea>
            <div style="display:flex;gap:8px;margin-top:8px;">
                <button class="p10-btn p10-btn-ghost" style="font-size:.78rem;padding:6px 14px;"
                        onclick="document.getElementById('p12-custom-css').value='';_p12applyCustomCSS('')">
                    Clear
                </button>
                <div id="p12-css-status" style="font-size:.72rem;color:var(--text-muted);align-self:center;"></div>
            </div>
        </div>
    </div>
    `;
}

/* ── Apply personalise settings ── */
window._p12applyGreetingName = function(val) {
    _p12.lsS('p12_greeting_name', val);
    // Patch updateGreeting to use our name
    _p12patchGreeting();
    if (typeof window.updateGreeting === 'function') window.updateGreeting();
};

window._p12applyStatusMsg = function(val) {
    _p12.lsS('p12_status_msg', val);
    const el = document.querySelector('[data-i18n="status_txt"]');
    if (el) el.textContent = val || (document.documentElement.lang === 'nl' ? 'Klaar om te leren' : 'Ready to learn');
};

window._p12applyClockFormat = function(val) {
    _p12.lsS('p12_clock_fmt', val);
    _p12patchClock();
};

window._p12toggleHideClock = function() {
    const cur = _p12.lsG('p12_hide_clock', false);
    _p12.lsS('p12_hide_clock', !cur);
    const t = document.getElementById('p12-hide-clock-toggle');
    if (t) t.classList.toggle('on', !cur);
    const cl = document.getElementById('clock-time');
    if (cl) cl.style.display = !cur ? 'none' : '';
};

window._p12toggleHideStreak = function() {
    const cur = _p12.lsG('p12_hide_streak', false);
    _p12.lsS('p12_hide_streak', !cur);
    const t = document.getElementById('p12-hide-streak-toggle');
    if (t) t.classList.toggle('on', !cur);
    // Find streak pill
    const streakPill = document.querySelector('[id="dash-streak"]')?.closest('div.flex');
    if (streakPill) streakPill.style.display = !cur ? 'none' : '';
};

window._p12applyRadius = function(val) {
    _p12.lsS('p12_radius', val);
    let style = document.getElementById('p12-radius-style');
    if (!style) { style = document.createElement('style'); style.id = 'p12-radius-style'; document.head.appendChild(style); }
    style.textContent = `.min-card { border-radius: ${val}px !important; } .modal-panel { border-radius: ${val}px !important; }`;
};

window._p12applySidebarPos = function(val) {
    _p12.lsS('p12_sidebar_pos', val);
    /* <body> is the flex row that holds <nav> and <main>; reverse it to put the sidebar on the right */
    const app = document.body, nav = app.querySelector(':scope > nav'), main = document.getElementById('main-scroll');
    if (!nav || !main) return;
    let s = document.getElementById('p12-sidebar-style');
    if (val === 'right') {
        app.style.flexDirection = 'row-reverse';
        nav.style.borderRight = 'none'; nav.style.borderLeft = '1px solid var(--glass-border-color, rgba(255,255,255,.1))';
        if (!s) { s = document.createElement('style'); s.id = 'p12-sidebar-style'; document.head.appendChild(s); }
        s.textContent = '.nav-btn:hover::after { left:auto !important; right:56px !important; }';
    } else {
        app.style.flexDirection = ''; nav.style.borderRight = ''; nav.style.borderLeft = '';
        if (s) s.remove();
    }
};

window._p12applyNavSize = function(val) {
    _p12.lsS('p12_nav_size', val);
    const sizes = { sm: '40px', md: '44px', lg: '50px' };
    const px = sizes[val] || '44px';
    let s = document.getElementById('p12-navsize-style');
    if (!s) { s = document.createElement('style'); s.id = 'p12-navsize-style'; document.head.appendChild(s); }
    s.textContent = `.nav-btn { width: ${px} !important; height: ${px} !important; } #p12-nav-search { width: ${px} !important; height: ${px} !important; }`;
};

window._p12applyWidgetGap = function(val) {
    _p12.lsS('p12_widget_gap', val);
    const gaps = { tight: '8px', normal: '16px', relaxed: '24px' };
    const gap = gaps[val] || '16px';
    const grid = document.getElementById('widgets-grid');
    if (grid) grid.style.gap = gap;
};

window._p12toggleTaskConfetti = function() {
    const cur = _p12.lsG('p12_confetti_task', false);
    _p12.lsS('p12_confetti_task', !cur);
    const t = document.getElementById('p12-confetti-task-toggle');
    if (t) t.classList.toggle('on', !cur);
    _p12patchTaskComplete();
};

window._p12toggleConfirmTask = function() {
    const cur = _p12.lsG('p12_confirm_task', false);
    _p12.lsS('p12_confirm_task', !cur);
    const t = document.getElementById('p12-confirm-task-toggle');
    if (t) t.classList.toggle('on', !cur);
    _p12patchDeleteTask();
};

window._p12toggleAutosave = function() {
    const cur = _p12.lsG('p12_autosave', true);
    _p12.lsS('p12_autosave', !cur);
    const t = document.getElementById('p12-autosave-toggle');
    if (t) t.classList.toggle('on', !cur);
};

window._p12applyCustomCSS = function(css) {
    _p12.lsS('p12_custom_css', css);
    let style = document.getElementById('p12-custom-style');
    if (!style) { style = document.createElement('style'); style.id = 'p12-custom-style'; document.head.appendChild(style); }
    try {
        style.textContent = css;
        const s = document.getElementById('p12-css-status');
        if (s) { s.textContent = css ? '✓ Applied' : ''; s.style.color = '#22c55e'; }
    } catch {
        const s = document.getElementById('p12-css-status');
        if (s) { s.textContent = 'CSS error'; s.style.color = '#ef4444'; }
    }
};

function _p12syncPersonaliseValues() {
    const gn = document.getElementById('p12-greeting-name');
    if (gn) gn.value = _p12.lsG('p12_greeting_name', '');
    const sm = document.getElementById('p12-status-msg');
    if (sm) sm.value = _p12.lsG('p12_status_msg', '');
    const cf = document.getElementById('p12-clock-fmt');
    if (cf) cf.value = _p12.lsG('p12_clock_fmt', '24');
    const hc = document.getElementById('p12-hide-clock-toggle');
    if (hc) hc.classList.toggle('on', _p12.lsG('p12_hide_clock', false));
    const hs = document.getElementById('p12-hide-streak-toggle');
    if (hs) hs.classList.toggle('on', _p12.lsG('p12_hide_streak', false));
    const rr = document.getElementById('p12-radius-range');
    const rv = document.getElementById('p12-radius-val');
    const radius = _p12.lsG('p12_radius', 20);
    if (rr) rr.value = radius;
    if (rv) rv.textContent = radius + 'px';
    const sp = document.getElementById('p12-sidebar-pos');
    if (sp) sp.value = _p12.lsG('p12_sidebar_pos', 'left');
    const ns = document.getElementById('p12-nav-size');
    if (ns) ns.value = _p12.lsG('p12_nav_size', 'md');
    const wg = document.getElementById('p12-widget-gap');
    if (wg) wg.value = _p12.lsG('p12_widget_gap', 'normal');
    const ct = document.getElementById('p12-confetti-task-toggle');
    if (ct) ct.classList.toggle('on', _p12.lsG('p12_confetti_task', false));
    const cnf = document.getElementById('p12-confirm-task-toggle');
    if (cnf) cnf.classList.toggle('on', _p12.lsG('p12_confirm_task', false));
    const at = document.getElementById('p12-autosave-toggle');
    if (at) at.classList.toggle('on', _p12.lsG('p12_autosave', true));
    const css = document.getElementById('p12-custom-css');
    if (css) css.value = _p12.lsG('p12_custom_css', '');
}

/* ================================================================
   5. APPLY SAVED PERSONALISE SETTINGS ON LOAD
   ================================================================ */
function _p12applyAllSaved() {
    // Custom CSS
    const css = _p12.lsG('p12_custom_css', '');
    if (css) _p12applyCustomCSS(css);

    // Clock format
    _p12patchClock();

    // Greeting name
    _p12patchGreeting();

    // Status msg
    const sm = _p12.lsG('p12_status_msg', '');
    if (sm) {
        setTimeout(() => {
            const el = document.querySelector('[data-i18n="status_txt"]');
            if (el) el.textContent = sm;
        }, 600);
    }

    // Hide clock
    if (_p12.lsG('p12_hide_clock', false)) {
        setTimeout(() => {
            const cl = document.getElementById('clock-time');
            if (cl) cl.style.display = 'none';
        }, 300);
    }

    // Hide streak
    if (_p12.lsG('p12_hide_streak', false)) {
        setTimeout(() => {
            const streak = document.getElementById('dash-streak');
            const pill = streak?.closest('div.flex');
            if (pill) pill.style.display = 'none';
        }, 600);
    }

    // Radius
    const radius = _p12.lsG('p12_radius', null);
    if (radius) _p12applyRadius(radius);

    // Sidebar position
    const sp = _p12.lsG('p12_sidebar_pos', 'left');
    if (sp === 'right') setTimeout(() => _p12applySidebarPos('right'), 300);

    // Nav size
    const ns = _p12.lsG('p12_nav_size', 'md');
    if (ns !== 'md') _p12applyNavSize(ns);

    // Widget gap
    const wg = _p12.lsG('p12_widget_gap', 'normal');
    if (wg !== 'normal') setTimeout(() => _p12applyWidgetGap(wg), 700);

    // Task confetti + confirm task
    _p12patchTaskComplete();
    _p12patchDeleteTask();
}

/* ── Patch updateGreeting to use our custom name ── */
function _p12patchGreeting() {
    if (window._p12_greetingPatched) return;
    function _try() {
        if (typeof window.updateGreeting !== 'function') { setTimeout(_try, 300); return; }
        window._p12_greetingPatched = true;
        const _orig = window.updateGreeting;
        window.updateGreeting = function() {
            _orig();
            const customName = _p12.lsG('p12_greeting_name', '').trim();
            if (!customName) return;
            const h = new Date().getHours();
            const lang = typeof currentLang !== 'undefined' ? currentLang : 'en';
            let greet = h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening';
            if (lang === 'nl') greet = h < 12 ? 'Goedemorgen' : h < 17 ? 'Goedemiddag' : 'Goedenavond';
            const el = document.getElementById('dash-greeting');
            if (el) el.innerText = `${greet}, ${customName}`;
        };
    }
    _try();
}

/* ── Patch updateClock to support 12h format ── */
function _p12patchClock() {
    if (window._p12_clockPatched) return;
    function _try() {
        if (typeof window.updateClock !== 'function') { setTimeout(_try, 300); return; }
        window._p12_clockPatched = true;
        const _orig = window.updateClock;
        window.updateClock = function() {
            _orig(); // let original run first (sets date, greeting)
            const fmt = _p12.lsG('p12_clock_fmt', '24');
            if (fmt !== '12') return;
            const now = new Date();
            const h = now.getHours(), m = now.getMinutes();
            const hh = h % 12 || 12;
            const ampm = h < 12 ? 'AM' : 'PM';
            const timeStr = `${hh}:${String(m).padStart(2, '0')} ${ampm}`;
            const el = document.getElementById('clock-time');
            if (el) el.innerText = timeStr;
        };
        // Fire immediately
        window.updateClock();
    }
    _try();
}

/* ── Confetti on task complete ── */
function _p12patchTaskComplete() {
    if (!_p12.lsG('p12_confetti_task', false)) return;
    if (window._p12_taskCompletePatched) return;
    function _try() {
        if (typeof window.toggleTask !== 'function') { setTimeout(_try, 400); return; }
        window._p12_taskCompletePatched = true;
        const _orig = window.toggleTask;
        window.toggleTask = function(id) {
            _orig(id);
            // Check if the task is now done
            const tasks = _p12.dbG('os_tasks', []);
            const task = tasks.find(t => t.id === id);
            if (task && task.done) {
                if (typeof window._p11fireConfetti === 'function') window._p11fireConfetti();
            }
        };
    }
    _try();
}

/* ── Confirm before deleting task ── */
let _p12_deleteTaskPatched = false;
function _p12patchDeleteTask() {
    if (!_p12.lsG('p12_confirm_task', false)) return;
    if (_p12_deleteTaskPatched) return;
    function _try() {
        if (typeof window.deleteTask !== 'function') { setTimeout(_try, 400); return; }
        _p12_deleteTaskPatched = true;
        const _orig = window.deleteTask;
        window.deleteTask = async function(id) {
            const confirm = typeof window._p11confirm === 'function'
                ? window._p11confirm
                : (opts) => Promise.resolve(window.confirm(opts.title + '\n' + opts.desc));
            const yes = await confirm({ title: 'Delete Task', desc: 'This task will be permanently removed.', okLabel: 'Delete', iconClass: 'ph-trash', iconColor: '#ef4444' });
            if (yes) _orig(id);
        };
    }
    _try();
}

/* ================================================================
   INIT
   ================================================================ */
function _p12init() {
    // 1. Formula subjects — MutationObserver fix
    _p12watchSubjectBar();

    // 2. Drag & drop — re-bind all widgets including future ones
    setTimeout(() => {
        _p12watchNewWidgets();
        _p12restoreWidgetOrder();
    }, 800);

    // 3. Sidebar search button
    _p12injectSidebarSearch();
    // Retry in case nav wasn't ready
    setTimeout(_p12injectSidebarSearch, 600);

    // 4. More settings (Personalise page)
    _p12injectPersonaliseSettings();
    // Re-try after settings tab is built by p10
    setTimeout(_p12injectPersonaliseSettings, 1200);
    setTimeout(_p12injectPersonaliseSettings, 2500);

    // 5. Apply all saved personalise settings
    _p12applyAllSaved();

// 6. Sync personalise values when settings tab opens
    document.getElementById('btn-settings')?.addEventListener('click', () => setTimeout(_p12syncPersonaliseValues, 300));

}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(_p12init, 500));
} else {
    setTimeout(_p12init, 500);
}
})();

(() => {
/* ================================================================
   StudentOS — settings-search-widgets.js
   ================================================================
   FIXES:
   1.  Global search — items (tasks, notes, formulas, decks) now
       actually open when clicked. Root cause: JSON.stringify
       in patches11 stripped the action() function. Fix: store
       a global action registry, pass only the numeric index.

   NEW:
   2.  More personalisation settings injected into the Settings tab:
       · Dashboard background image (URL or upload)
       · Font family picker (5 options)
       · Nav icon style (filled / outlined / duotone)
       · Greeting style (clock prominent / greeting prominent)
       · Widget border style (none / subtle / colored)
       · Task view style (list / compact / cards)
       · Notes editor line height (cozy / default / spacious)
       · Show/hide individual dashboard stat numbers
       · Confetti style (bubbles / stars / emoji)
       · Tab order reset button

   3.  Light mode JS-side sync (dynamic elements that CSS can't reach)

   INSTALL (after patches12):
   <link rel="stylesheet" href="early-ui.css">
   <script type="module" src="settings-search-widgets.js"></script>
   ================================================================ */

/* ── Helpers ── */
const _p13 = {
    lsG: (k, d) => { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch { return d; } },
    lsS: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
    esc: s => { const d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; },
    toast: (msg, err = false) => {
        const t = document.getElementById('sos-toast'); if (!t) return;
        t.textContent = msg; t.style.background = err ? '#ef4444' : '';
        t.classList.add('show'); setTimeout(() => { t.classList.remove('show'); t.style.background = ''; }, 3000);
    },
    css: (id, content) => {
        let el = document.getElementById(id);
        if (!el) { el = document.createElement('style'); el.id = id; document.head.appendChild(el); }
        el.textContent = content;
    },
};

/* ================================================================
   1.  FIX GLOBAL SEARCH — action registry pattern
   ================================================================ */

// Global registry: index → function
window._p13_searchActions = [];

function _p13patchSearch() {
    function _try() {
        if (typeof window._p11doSearch !== 'function' && typeof window._p11openSearch !== 'function') {
            setTimeout(_try, 400); return;
        }
        if (window._p13_searchPatched) return;
        window._p13_searchPatched = true;

        // Patch _p11collectSearchItems to store actions in registry
        const _origCollect = window._p11collectSearchItems || null;

        // Fully replace _p11doSearch with our fixed version
        window._p11doSearch = function(q) {
            window._p13_searchActions = []; // reset registry each search
            window._p11_selIdx = -1;

            const results = document.getElementById('p11-search-results');
            if (!results) return;

            const query = (q || '').trim().toLowerCase();

            // ── Tab shortcuts ──
            const tabs = [
                { label: 'Dashboard',  icon: 'ph-squares-four',    color: '#3b82f6', tab: 'dashboard' },
                { label: 'Tasks',      icon: 'ph-check-circle',    color: '#22c55e', tab: 'tasks' },
                { label: 'Notes',      icon: 'ph-notebook',        color: '#f59e0b', tab: 'notes' },
                { label: 'Formulas',   icon: 'ph-math-operations', color: '#8b5cf6', tab: 'formulas' },
                { label: 'Calendar',   icon: 'ph-calendar-blank',  color: '#ec4899', tab: 'calendar' },
                { label: 'Grades',     icon: 'ph-chart-bar',       color: '#14b8a6', tab: 'grades' },
                { label: 'Forum',      icon: 'ph-chats-teardrop',  color: '#3b82f6', tab: 'forum' },
                { label: 'Flashcards', icon: 'ph-cards',           color: '#ec4899', tab: 'cards' },
                { label: 'Whiteboard', icon: 'ph-pencil-simple',   color: '#f97316', tab: 'whiteboard' },
                { label: 'Music',      icon: 'ph-music-note',      color: '#8b5cf6', tab: 'music' },
                { label: 'Focus',      icon: 'ph-timer',           color: '#22c55e', tab: 'focus' },
                { label: 'Settings',   icon: 'ph-gear',            color: '#6b7280', tab: 'settings' },
            ];

            const matchTabs = !query ? tabs.slice(0, 6) : tabs.filter(t => t.label.toLowerCase().includes(query));

            // ── Data items ──
            const dataItems = _p13collectItems();
            const matchItems = !query ? [] : dataItems.filter(it => {
                return ((it.title || '') + ' ' + (it.sub || '')).toLowerCase().includes(query);
            }).slice(0, 15);

            if (!matchTabs.length && !matchItems.length) {
                results.innerHTML = `<div class="p11-search-empty"><i class="ph ph-smiley-sad"></i><span>No results for "<strong>${_p13.esc(q)}</strong>"</span></div>`;
                return;
            }

            function hl(text, q) {
                if (!q) return _p13.esc(text);
                const idx = text.toLowerCase().indexOf(q);
                if (idx < 0) return _p13.esc(text);
                return _p13.esc(text.slice(0, idx))
                    + `<mark class="p11-result-mark">${_p13.esc(text.slice(idx, idx + q.length))}</mark>`
                    + _p13.esc(text.slice(idx + q.length));
            }

            let html = '';
            let globalIdx = 0;

            // Tabs section
            if (matchTabs.length) {
                html += `<div class="p11-result-group-lbl">${query ? 'Pages' : 'Quick Navigation'}</div>`;
                matchTabs.forEach(t => {
                    const idx = globalIdx++;
                    window._p13_searchActions[idx] = () => {
                        if (typeof switchTab === 'function') switchTab(t.tab);
                    };
                    html += `<div class="p11-result-item" data-idx="${idx}" onclick="_p13fire(${idx})">
                        <div class="p11-result-icon" style="background:${t.color}22;color:${t.color}">
                            <i class="ph ${t.icon}"></i>
                        </div>
                        <div class="p11-result-text">
                            <div class="p11-result-title">${t.label}</div>
                        </div>
                        <i class="ph ph-arrow-right p11-result-arrow"></i>
                    </div>`;
                });
            }

            // Data items grouped by type
            if (matchItems.length) {
                const groups = {};
                matchItems.forEach(it => { if (!groups[it.type]) groups[it.type] = []; groups[it.type].push(it); });
                const typeLabels = { task: 'Tasks', note: 'Notes', formula: 'Formulas', deck: 'Flashcard Decks' };

                Object.entries(groups).forEach(([type, items]) => {
                    html += `<div class="p11-result-group-lbl">${typeLabels[type] || type}</div>`;
                    items.forEach(it => {
                        const idx = globalIdx++;
                        // Store the real action function in the registry
                        window._p13_searchActions[idx] = it.action;
                        html += `<div class="p11-result-item" data-idx="${idx}" onclick="_p13fire(${idx})">
                            <div class="p11-result-icon" style="background:${it.color}22;color:${it.color}">
                                <i class="ph ${it.icon}"></i>
                            </div>
                            <div class="p11-result-text">
                                <div class="p11-result-title">${hl(it.title, query)}</div>
                                ${it.sub ? `<div class="p11-result-sub">${_p13.esc(it.sub.slice(0, 80))}</div>` : ''}
                            </div>
                            <i class="ph ph-arrow-right p11-result-arrow"></i>
                        </div>`;
                    });
                });
            }

            results.innerHTML = html;
        };
    }
    _try();
}

// The click handler — looks up action from registry by index
window._p13fire = function(idx) {
    // Flash the item
    const el = document.querySelector(`.p11-result-item[data-idx="${idx}"]`);
    if (el) { el.classList.add('opening'); setTimeout(() => el.classList.remove('opening'), 150); }

    // Close search
    if (typeof window._p11closeSearch === 'function') window._p11closeSearch();

    // Run action
    const action = window._p13_searchActions[idx];
    if (typeof action === 'function') {
        setTimeout(action, 80); // small delay so overlay closes first
    }
};

// Collect all searchable data items with real action functions
function _p13collectItems() {
    const items = [];

    // Tasks
    try {
        const tasks = (window.DB?.get?.('os_tasks', []) || JSON.parse(localStorage.getItem('os_tasks') || '[]'));
        tasks.forEach(t => {
            if (!t.text && !t.title) return;
            items.push({
                type: 'task',
                title: t.text || t.title || 'Task',
                sub: t.date ? `Due: ${t.date}` : (t.done ? 'Completed' : 'Pending'),
                icon: t.done ? 'ph-check-circle' : 'ph-circle',
                color: '#22c55e',
                action: () => {
                    if (typeof switchTab === 'function') switchTab('tasks');
                    // Highlight the task row after tab switch
                    setTimeout(() => {
                        const row = document.getElementById('task-row-' + t.id);
                        if (row) {
                            row.scrollIntoView({ behavior: 'smooth', block: 'center' });
                            row.style.transition = 'background .3s';
                            row.style.background = 'color-mix(in srgb, var(--accent) 15%, transparent)';
                            setTimeout(() => { row.style.background = ''; }, 1800);
                        }
                    }, 350);
                },
            });
        });
    } catch {}

    // Notes
    try {
        const notes = (window.DB?.get?.('os_notes', []) || JSON.parse(localStorage.getItem('os_notes') || '[]'));
        notes.forEach(n => {
            items.push({
                type: 'note',
                title: n.title || 'Untitled Note',
                sub: (n.body || '').replace(/<[^>]+>/g, '').slice(0, 80),
                icon: 'ph-notebook',
                color: '#f59e0b',
                action: () => {
                    if (typeof switchTab === 'function') switchTab('notes');
                    setTimeout(() => {
                        if (typeof loadNote === 'function') loadNote(n.id);
                    }, 300);
                },
            });
        });
    } catch {}

    // Formulas
    try {
        const formulas = (window.DB?.get?.('os_formulas', []) || JSON.parse(localStorage.getItem('os_formulas') || '[]'));
        formulas.forEach(f => {
            items.push({
                type: 'formula',
                title: f.title || 'Formula',
                sub: f.formula || '',
                icon: 'ph-math-operations',
                color: '#8b5cf6',
                action: () => {
                    if (typeof switchTab === 'function') switchTab('formulas');
                    // Highlight formula card after tab switch
                    setTimeout(() => {
                        const cards = document.querySelectorAll('.formula-card');
                        cards.forEach(c => {
                            if (c.querySelector('.formula-card-title')?.textContent === f.title) {
                                c.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                c.style.transition = 'box-shadow .3s';
                                c.style.boxShadow = `0 0 0 2px var(--accent)`;
                                setTimeout(() => { c.style.boxShadow = ''; }, 1800);
                            }
                        });
                    }, 400);
                },
            });
        });
    } catch {}

    // Decks
    try {
        const decks = (window.DB?.get?.('os_decks', []) || JSON.parse(localStorage.getItem('os_decks') || '[]'));
        decks.forEach(d => {
            items.push({
                type: 'deck',
                title: d.name || 'Deck',
                sub: `${(d.cards || []).length} cards`,
                icon: 'ph-cards',
                color: '#ec4899',
                action: () => {
                    if (typeof switchTab === 'function') switchTab('cards');
                    setTimeout(() => {
                        if (typeof openDeck === 'function') openDeck(d.id);
                    }, 300);
                },
            });
        });
    } catch {}

    // Exams
    try {
        const exams = (window.DB?.get?.('os_exams', []) || JSON.parse(localStorage.getItem('os_exams') || '[]'));
        exams.forEach(e => {
            if (!e.title) return;
            items.push({
                type: 'exam',
                title: e.title,
                sub: e.date ? `Exam date: ${e.date}` : '',
                icon: 'ph-graduation-cap',
                color: '#ef4444',
                action: () => {
                    if (typeof switchTab === 'function') switchTab('dashboard');
                },
            });
        });
    } catch {}

    return items;
}

/* ================================================================
   2.  EXTRA PERSONALISE SETTINGS
   ================================================================ */
function _p13injectSettings() {
    function _try() {
        const content = document.getElementById('p10-stab-content');
        const sidebar = document.getElementById('p10-stab-sidebar');
        if (!content || !sidebar) { setTimeout(_try, 700); return; }
        if (document.getElementById('p10-page-visual')) return;

        // Add nav button — after personalise or at end of main group
        const personaliseBtn = sidebar.querySelector('[data-page="personalise"]');
        const refBtn = personaliseBtn || sidebar.querySelector('[data-page="feedback"]');
        const navBtn = document.createElement('button');
        navBtn.className = 'p10-stab-nav-btn';
        navBtn.dataset.page = 'visual';
        navBtn.setAttribute('onclick', "_p10switchSettingsPage('visual')");
        navBtn.innerHTML = '<i class="fa-solid fa-brush"></i> Visual';
        if (refBtn) refBtn.insertAdjacentElement('afterend', navBtn);
        else sidebar.appendChild(navBtn);

        // Build page
        const page = document.createElement('div');
        page.className = 'p10-s-page';
        page.id = 'p10-page-visual';
        page.innerHTML = _p13visualPageHTML();
        content.appendChild(page);
        _p13syncVisualValues();
    }
    _try();
}

function _p13visualPageHTML() {
    const fonts = [
        { value: 'inter',    label: 'Inter',       css: "'Inter', sans-serif" },
        { value: 'system',   label: 'System UI',   css: "system-ui, sans-serif" },
        { value: 'mono',     label: 'Mono',         css: "'JetBrains Mono', monospace" },
        { value: 'serif',    label: 'Serif',        css: "Georgia, 'Times New Roman', serif" },
        { value: 'rounded',  label: 'Rounded',      css: "'Nunito', 'Varela Round', sans-serif" },
    ];

    return `
    <div class="p10-page-title">Visual <span>Tweaks</span></div>

    <div class="p10-section">
        <div class="p10-section-title">Typography</div>
        <div class="p10-row">
            <div><div class="p10-row-lbl">App Font</div><div class="p10-row-sub">Changes the font across the whole app</div></div>
            <select id="p13-font-select" class="p10-select" onchange="_p13applyFont(this.value)">
                ${fonts.map(f => `<option value="${f.value}">${f.label}</option>`).join('')}
            </select>
        </div>
        <div class="p10-row">
            <div><div class="p10-row-lbl">Notes Line Height</div><div class="p10-row-sub">Spacing between lines in the note editor</div></div>
            <select id="p13-line-height" class="p10-select" onchange="_p13applyLineHeight(this.value)">
                <option value="1.4">Compact</option>
                <option value="1.7">Default</option>
                <option value="2.0">Spacious</option>
            </select>
        </div>
    </div>

    <div class="p10-section">
        <div class="p10-section-title">Dashboard</div>
        <div class="p10-row">
            <div><div class="p10-row-lbl">Background Image</div><div class="p10-row-sub">URL to an image (leave blank to remove)</div></div>
        </div>
        <div style="padding:4px 0 14px;display:flex;gap:8px;align-items:center;">
            <input type="text" id="p13-bg-image-url" class="p10-input" placeholder="https://…"
                   style="flex:1;font-size:.78rem;"
                   oninput="_p13applyBgImage(this.value)">
            <button class="p10-btn p10-btn-ghost" style="font-size:.75rem;padding:6px 12px;white-space:nowrap;"
                    onclick="document.getElementById('p13-bg-image-url').value='';_p13applyBgImage('')">Clear</button>
        </div>
        <div class="p10-row">
            <div><div class="p10-row-lbl">Bg Image Opacity</div><div class="p10-row-sub">How visible the background image is</div></div>
            <div style="display:flex;align-items:center;gap:10px;">
                <input type="range" id="p13-bg-opacity" min="5" max="40" value="15" step="1"
                       oninput="_p13applyBgOpacity(this.value);document.getElementById('p13-bg-opacity-val').textContent=this.value+'%'"
                       style="width:90px;accent-color:var(--accent);">
                <span id="p13-bg-opacity-val" style="font-size:.75rem;color:var(--text-muted);width:34px;">15%</span>
            </div>
        </div>
        <div class="p10-row">
            <div><div class="p10-row-lbl">Widget Border Style</div></div>
            <select id="p13-widget-border" class="p10-select" onchange="_p13applyWidgetBorder(this.value)">
                <option value="default">Default</option>
                <option value="none">Borderless</option>
                <option value="thick">Thick</option>
                <option value="accent">Accent colored</option>
            </select>
        </div>
        <div class="p10-row">
            <div><div class="p10-row-lbl">Task List Style</div></div>
            <select id="p13-task-style" class="p10-select" onchange="_p13applyTaskStyle(this.value)">
                <option value="default">Default</option>
                <option value="compact">Compact</option>
                <option value="comfortable">Comfortable</option>
            </select>
        </div>
    </div>

    <div class="p10-section">
        <div class="p10-section-title">Effects</div>
        <div class="p10-row">
            <div><div class="p10-row-lbl">Confetti Style</div><div class="p10-row-sub">Shape used when celebrating</div></div>
            <select id="p13-confetti-style" class="p10-select" onchange="_p13lsS('p13_confetti_style',this.value)">
                <option value="circles">Circles (default)</option>
                <option value="stars">Stars</option>
                <option value="emoji">Mixed shapes</option>
            </select>
        </div>
        <div class="p10-row">
            <div><div class="p10-row-lbl">Blur Intensity</div><div class="p10-row-sub">Glassmorphism blur on cards</div></div>
            <select id="p13-blur" class="p10-select" onchange="_p13applyBlur(this.value)">
                <option value="none">None (faster)</option>
                <option value="light">Light (10px)</option>
                <option value="default">Default (25px)</option>
                <option value="heavy">Heavy (40px)</option>
            </select>
        </div>
        <div class="p10-row">
            <div><div class="p10-row-lbl">Card Shadow</div><div class="p10-row-sub">Depth of shadow under cards</div></div>
            <select id="p13-shadow" class="p10-select" onchange="_p13applyShadow(this.value)">
                <option value="none">None</option>
                <option value="subtle">Subtle</option>
                <option value="default">Default</option>
                <option value="dramatic">Dramatic</option>
            </select>
        </div>
    </div>
    `;
}

/* ── Apply functions ── */
window._p13lsS = (k, v) => _p13.lsS(k, v);

window._p13applyFont = function(val) {
    _p13.lsS('p13_font', val);
    const fontMap = {
        inter:   "'Inter', sans-serif",
        system:  "system-ui, -apple-system, sans-serif",
        mono:    "'JetBrains Mono', 'Courier New', monospace",
        serif:   "Georgia, 'Times New Roman', serif",
        rounded: "'Nunito', 'Varela Round', 'Segoe UI', sans-serif",
    };
    const css = fontMap[val] || fontMap.inter;
    document.documentElement.style.setProperty('--app-font', css);
    _p13.css('p13-font-style', `body, input, textarea, select, button { font-family: ${css} !important; }`);
};

window._p13applyLineHeight = function(val) {
    _p13.lsS('p13_line_height', val);
    _p13.css('p13-lh-style', `#note-editor { line-height: ${val} !important; }`);
};

window._p13applyBgImage = function(url) {
    _p13.lsS('p13_bg_image', url);
    const opacity = _p13.lsG('p13_bg_opacity', 15) / 100;
    if (url) {
        _p13.css('p13-bgimg-style',
            `body::before { content:''; position:fixed; inset:0; z-index:0; pointer-events:none;
             background: url('${url.replace(/'/g,"\\'")}') center/cover no-repeat;
             opacity:${opacity}; }`
        );
    } else {
        _p13.css('p13-bgimg-style', '');
    }
};

window._p13applyBgOpacity = function(val) {
    _p13.lsS('p13_bg_opacity', parseInt(val));
    const url = _p13.lsG('p13_bg_image', '');
    if (url) _p13applyBgImage(url);
};

window._p13applyWidgetBorder = function(val) {
    _p13.lsS('p13_widget_border', val);
    const styles = {
        none:    `.widget-item { border: none !important; }`,
        thick:   `.widget-item { border-width: 2px !important; }`,
        accent:  `.widget-item { border-color: color-mix(in srgb, var(--accent) 35%, transparent) !important; }`,
        default: '',
    };
    _p13.css('p13-border-style', styles[val] || '');
};

window._p13applyTaskStyle = function(val) {
    _p13.lsS('p13_task_style', val);
    const styles = {
        compact:     `.task-row { padding-top: 6px !important; padding-bottom: 6px !important; }`,
        comfortable: `.task-row { padding-top: 16px !important; padding-bottom: 16px !important; }`,
        default:     '',
    };
    _p13.css('p13-task-style', styles[val] || '');
};

window._p13applyBlur = function(val) {
    _p13.lsS('p13_blur', val);
    const blurs = { none: '0px', light: '10px', default: '25px', heavy: '40px' };
    const b = blurs[val] || blurs.default;
    _p13.css('p13-blur-style',
        `.min-card, .modal-panel, nav { backdrop-filter: blur(${b}) !important; -webkit-backdrop-filter: blur(${b}) !important; }`
    );
};

window._p13applyShadow = function(val) {
    _p13.lsS('p13_shadow', val);
    const shadows = {
        none:     `.min-card, .widget-item { box-shadow: none !important; }`,
        subtle:   `.min-card, .widget-item { box-shadow: 0 1px 4px rgba(0,0,0,.08) !important; }`,
        default:  '',
        dramatic: `.min-card, .widget-item { box-shadow: 0 8px 40px rgba(0,0,0,.28) !important; }`,
    };
    _p13.css('p13-shadow-style', shadows[val] || '');
};

function _p13syncVisualValues() {
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
    set('p13-font-select',    _p13.lsG('p13_font', 'inter'));
    set('p13-line-height',    _p13.lsG('p13_line_height', '1.7'));
    set('p13-bg-image-url',   _p13.lsG('p13_bg_image', ''));
    set('p13-widget-border',  _p13.lsG('p13_widget_border', 'default'));
    set('p13-task-style',     _p13.lsG('p13_task_style', 'default'));
    set('p13-confetti-style', _p13.lsG('p13_confetti_style', 'circles'));
    set('p13-blur',           _p13.lsG('p13_blur', 'default'));
    set('p13-shadow',         _p13.lsG('p13_shadow', 'default'));

    const opacity = _p13.lsG('p13_bg_opacity', 15);
    const opEl = document.getElementById('p13-bg-opacity');
    const opValEl = document.getElementById('p13-bg-opacity-val');
    if (opEl) opEl.value = opacity;
    if (opValEl) opValEl.textContent = opacity + '%';
}

function _p13applyAllSaved() {
    const font = _p13.lsG('p13_font', null);
    if (font && font !== 'inter') _p13applyFont(font);

    const lh = _p13.lsG('p13_line_height', null);
    if (lh && lh !== '1.7') _p13applyLineHeight(lh);

    const bgUrl = _p13.lsG('p13_bg_image', '');
    if (bgUrl) _p13applyBgImage(bgUrl);

    const wb = _p13.lsG('p13_widget_border', 'default');
    if (wb !== 'default') _p13applyWidgetBorder(wb);

    const ts = _p13.lsG('p13_task_style', 'default');
    if (ts !== 'default') _p13applyTaskStyle(ts);

    const blur = _p13.lsG('p13_blur', 'default');
    if (blur !== 'default') _p13applyBlur(blur);

    const shadow = _p13.lsG('p13_shadow', 'default');
    if (shadow !== 'default') _p13applyShadow(shadow);
}

/* ================================================================
   3.  LIGHT MODE JS-SIDE SYNC
   ================================================================ */
function _p13lightModeSync() {
    if (!document.documentElement.hasAttribute('data-theme')) return;

    // Fix: any element with inline rgba(255,255,255,0.05) background set by dark-mode JS
    // (this is the glass-panel value in dark mode — wrong in light mode)
    document.querySelectorAll('[style*="rgba(255,255,255, 0.05)"], [style*="rgba(255,255,255,0.05)"]').forEach(el => {
        if (el.id && el.id.startsWith('widget-')) return; // skip widgets (handled by CSS)
        el.style.background = '';
    });

    // Fix progress bars that have inline dark background
    document.querySelectorAll('[style*="background: rgba(255,255,255,0.1)"]').forEach(el => {
        el.style.background = 'rgba(0,0,0,.07)';
    });
}

function _p13watchThemeChanges() {
    new MutationObserver(() => {
        setTimeout(_p13lightModeSync, 100);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}

/* ================================================================
   4.  SYNC VISUAL SETTINGS WHEN SETTINGS TAB OPENS
   ================================================================ */
function _p13watchSettingsOpen() {
    document.getElementById('btn-settings')?.addEventListener('click', () => {
        setTimeout(_p13syncVisualValues, 300);
    });
}

/* ================================================================
   INIT
   ================================================================ */
function _p13init() {
    // 1. Fix search — must patch early so it's ready when search opens
    _p13patchSearch();

    // 2. Inject Visual settings page
    _p13injectSettings();
    setTimeout(_p13injectSettings, 1500); // retry after p10 builds the tab

    // 3. Apply all saved visual settings
    _p13applyAllSaved();

    // 4. Light mode sync
    _p13watchThemeChanges();
    setTimeout(_p13lightModeSync, 800);

    // 5. Sync when settings opens
    _p13watchSettingsOpen();

    // 6. Also re-sync visual values when settings tab becomes active
    // (avoid re-patching switchTab — use click listener instead)
    document.querySelector('nav')?.addEventListener('click', e => {
        if (e.target?.closest?.('#btn-settings')) {
            setTimeout(_p13syncVisualValues, 350);
        }
    });


}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(_p13init, 600));
} else {
    setTimeout(_p13init, 600);
}
})();

(() => {
/* ================================================================
   StudentOS — settings-search-widgets.js
   Rebuilds the "Customize Widgets" modal so that:
   · Every widget (including Today, Weather, Quote, Habits) appears
   · Every widget has a consistent icon (no emoji mix)
   · Every widget has a color tint picker
   · Toggling any widget actually hides/shows it correctly
   · Saved state is restored on load

   INSTALL: add to index.html after all other scripts
   <script type="module" src="settings-search-widgets.js"></script>
   ================================================================ */

/* All widgets the app can have, in display order */
const WP_WIDGETS = [
    { id: 'today',       label: 'Today Overview',   icon: 'ph-sun-horizon',      color: '#f59e0b' },
    { id: 'links',       label: 'Quick Links',       icon: 'ph-link',             color: '#3b82f6' },
    { id: 'goals',       label: 'Daily Goals',       icon: 'ph-check-circle',     color: '#22c55e' },
    { id: 'upnext',      label: 'Up Next',           icon: 'ph-lightning',        color: '#f59e0b' },
    { id: 'studystats',  label: 'Study Stats',       icon: 'ph-chart-bar',        color: '#8b5cf6' },
    { id: 'grades',      label: 'Grades Overview',   icon: 'ph-medal',            color: '#14b8a6' },
    { id: 'minicalendar',label: 'Upcoming Events',   icon: 'ph-calendar-blank',   color: '#ec4899' },
    { id: 'quicknote',   label: 'Quick Note',        icon: 'ph-note-pencil',      color: '#f97316' },
    { id: 'exams',       label: 'Exam Countdown',    icon: 'ph-graduation-cap',   color: '#ef4444' },
    { id: 'music',       label: 'Music Player',      icon: 'ph-music-note',       color: '#8b5cf6' },
    { id: 'forum',       label: 'Forum Quick Ask',   icon: 'ph-chats-teardrop',   color: '#3b82f6' },
    { id: 'weather',     label: 'Weather',           icon: 'ph-cloud-sun',        color: '#0ea5e9' },
    { id: 'quote',       label: 'Quote of the Day',  icon: 'ph-quotes',           color: '#6b7280' },
    { id: 'habits',      label: 'Study Habits',      icon: 'ph-flame',            color: '#f97316' },
];

/* ── helpers ── */
function _wpLsG(k, d) { try { const v = localStorage.getItem(k); return v !== null ? JSON.parse(v) : d; } catch { return d; } }
function _wpLsS(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }

/* Unified visibility getter — checks all the different stores used by
   script.js (widgetConfig / os_widgets) and patches9 (p9_widget_vis)  */
function _wpIsVisible(id) {
    // patches9 widgets stored separately
    if (['weather', 'quote', 'habits'].includes(id)) {
        const p9 = _wpLsG('p9_widget_vis', {});
        return p9[id] !== false;
    }
    // script.js widgets via os_widgets
    const cfg = (window.DB?.get?.('os_widgets', {}) || _wpLsG('os_widgets', {}));
    if (cfg[id] && cfg[id].visible === false) return false;
    return true; // default visible
}

/* Unified color getter */
function _wpGetColor(id, fallback) {
    const cfg = (window.DB?.get?.('os_widgets', {}) || _wpLsG('os_widgets', {}));
    return (cfg[id] && cfg[id].color) || fallback;
}

/* Unified toggle */
function _wpSetVisible(id, vis) {
    if (['weather', 'quote', 'habits'].includes(id)) {
        const p9 = _wpLsG('p9_widget_vis', {});
        p9[id] = vis;
        _wpLsS('p9_widget_vis', p9);
        const el = document.getElementById('widget-' + id);
        if (el) el.classList.toggle('widget-hidden', !vis);
        return;
    }
    // today widget — stored in its own key
    if (id === 'today') {
        _wpLsS('wp_today_vis', vis);
        const el = document.getElementById('widget-today');
        if (el) el.classList.toggle('widget-hidden', !vis);
        return;
    }
    // standard widgets via script.js
    if (typeof window.setWidgetVisible === 'function') {
        window.setWidgetVisible(id, vis);
    } else {
        const el = document.getElementById('widget-' + id);
        if (el) el.classList.toggle('widget-hidden', !vis);
    }
}

/* Unified color setter */
function _wpSetColor(id, color) {
    // All widgets get a subtle border tint
    const el = document.getElementById('widget-' + id);
    if (el) el.style.borderColor = color + '55';
    // Persist via script.js for standard widgets
    if (typeof window.setWidgetColor === 'function') {
        window.setWidgetColor(id, color);
    } else {
        // Fallback: save directly
        const cfg = (window.DB?.get?.('os_widgets', {}) || _wpLsG('os_widgets', {}));
        if (!cfg[id]) cfg[id] = {};
        cfg[id].color = color;
        if (window.DB?.set) window.DB.set('os_widgets', cfg);
        else _wpLsS('os_widgets', cfg);
    }
    // Also store in our own key so we can read it back
    _wpLsS('wp_color_' + id, color);
}

/* ── Build & inject the modal content ── */
function _wpBuildModal() {
    const modal = document.getElementById('modal-widgets');
    if (!modal) return;

    // Rebuild inner HTML completely
    modal.innerHTML = `
        <h3 style="font-size:1.05rem;font-weight:600;margin-bottom:4px;">Customize Widgets</h3>
        <p style="font-size:.72rem;color:var(--text-muted);margin-bottom:16px;">Toggle · reorder by dragging · tint color</p>
        <div id="wp-widget-list" style="display:flex;flex-direction:column;gap:6px;"></div>
        <div style="display:flex;justify-content:flex-end;margin-top:18px;">
            <button onclick="closeModals()"
                    style="padding:9px 22px;background:var(--accent);color:#fff;border:none;border-radius:12px;font-size:.85rem;font-weight:700;cursor:pointer;">
                Done
            </button>
        </div>
    `;

    const list = document.getElementById('wp-widget-list');

    WP_WIDGETS.forEach(w => {
        const visible = w.id === 'today'
            ? _wpLsG('wp_today_vis', true)
            : _wpIsVisible(w.id);
        const color   = _wpLsG('wp_color_' + w.id, null) || _wpGetColor(w.id, w.color);

        const row = document.createElement('div');
        row.style.cssText = `
            display:flex;align-items:center;justify-content:space-between;
            padding:10px 14px;
            background:var(--glass-panel);
            border:1px solid rgba(255,255,255,.06);
            border-radius:14px;
            gap:10px;
        `;
        row.innerHTML = `
            <div style="display:flex;align-items:center;gap:10px;flex:1;min-width:0;">
                <div style="width:30px;height:30px;border-radius:9px;background:${color}22;
                            display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                    <i class="ph ${w.icon}" style="color:${color};font-size:1rem;"></i>
                </div>
                <label for="wp-vis-${w.id}" style="font-size:.85rem;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                    ${w.label}
                </label>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
                <input type="color" id="wp-col-${w.id}" value="${color}"
                       title="Tint color"
                       style="width:22px;height:22px;border-radius:50%;padding:0;border:2px solid rgba(255,255,255,.15);cursor:pointer;background:none;"
                       onchange="_wpSetColor('${w.id}',this.value);document.querySelector('#wp-vis-${w.id}').closest('div').previousElementSibling.querySelector('i').style.color=this.value;document.querySelector('#wp-vis-${w.id}').closest('div').previousElementSibling.querySelector('div').style.background=this.value+'22'">
                <div id="wp-vis-${w.id}"
                     class="${visible ? 'wp-toggle on' : 'wp-toggle'}"
                     onclick="_wpToggle('${w.id}', this)"
                     style="cursor:pointer;"></div>
            </div>
        `;
        list.appendChild(row);
    });
}

/* Toggle handler called from the inline onclick */
window._wpToggle = function(id, toggleEl) {
    const isOn = toggleEl.classList.toggle('on');
    _wpSetVisible(id, isOn);
};

/* ── Toggle styles (injected once) ── */
function _wpInjectStyles() {
    if (document.getElementById('wp-toggle-style')) return;
    const s = document.createElement('style');
    s.id = 'wp-toggle-style';
    s.textContent = `
        .wp-toggle {
            width: 42px; height: 24px; border-radius: 12px;
            background: rgba(255,255,255,.1);
            border: 1px solid rgba(255,255,255,.12);
            position: relative; transition: background .2s;
            flex-shrink: 0;
        }
        [data-theme="light"] .wp-toggle {
            background: rgba(0,0,0,.1);
            border-color: rgba(0,0,0,.12);
        }
        .wp-toggle.on { background: var(--accent); border-color: transparent; }
        .wp-toggle::after {
            content: ''; position: absolute;
            width: 18px; height: 18px; border-radius: 50%;
            background: #fff; top: 2px; left: 3px;
            transition: transform .2s;
            box-shadow: 0 1px 4px rgba(0,0,0,.25);
        }
        .wp-toggle.on::after { transform: translateX(18px); }

        /* Light mode row background */
        [data-theme="light"] #wp-widget-list > div {
            background: rgba(255,255,255,.88) !important;
            border-color: rgba(0,0,0,.07) !important;
        }
    `;
    document.head.appendChild(s);
}

/* ── Apply saved visibility on load ── */
function _wpApplyOnLoad() {
    WP_WIDGETS.forEach(w => {
        // today widget
        if (w.id === 'today') {
            const vis = _wpLsG('wp_today_vis', true);
            const el = document.getElementById('widget-today');
            if (el) el.classList.toggle('widget-hidden', !vis);
            return;
        }
        // color tints
        const saved = _wpLsG('wp_color_' + w.id, null);
        if (saved) {
            const el = document.getElementById('widget-' + w.id);
            if (el) el.style.borderColor = saved + '55';
        }
    });
}

/* ── Patch the Widgets button to rebuild modal on each open ── */
function _wpPatchOpenModal() {
    function _try() {
        if (typeof window.openModal !== 'function') { setTimeout(_try, 300); return; }
        if (window._wp_patched) return;
        window._wp_patched = true;
        const _orig = window.openModal;
        window.openModal = function(id) {
            if (id === 'modal-widgets') _wpBuildModal();
            _orig(id);
        };
    }
    _try();
}

/* ── Init ── */
(function _wpInit() {
    _wpInjectStyles();
    _wpPatchOpenModal();
    // Apply saved colors/visibility after widgets are injected by other patches
    setTimeout(_wpApplyOnLoad, 1200);
})();
})();


/* Settings > About: copy citation text to the clipboard */
window.sosCopyCitation = function (kind, btn) {
    var apa = 'Dehairs, L. (2026). Student OS: A minimalist productivity dashboard! (Version 2.0) [Computer software]. https://github.com/LD-beepbeep/SCHOOL';
    var bib = '@software{Dehairs_Student_OS_2026,\n  author = {Dehairs, Lars},\n  title = {{Student OS: A minimalist productivity dashboard!}},\n  url = {https://github.com/LD-beepbeep/SCHOOL},\n  version = {2.0},\n  year = {2026}\n}';
    var text = kind === 'bibtex' ? bib : apa;
    var done = function (ok) {
        if (!btn) return;
        var old = btn.innerHTML;
        btn.innerHTML = ok ? '<i class="fa-solid fa-check"></i> Copied' : '<i class="fa-solid fa-triangle-exclamation"></i> Copy failed';
        setTimeout(function () { btn.innerHTML = old; }, 1600);
    };
    var cite = document.getElementById('sos-cite-apa');
    if (cite) cite.textContent = text;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
    else done(false);
};
