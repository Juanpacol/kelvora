#!/usr/bin/env python3
"""Makes Colombian invoices with simulated fraud in fixtures/bench, which git ignores.

Every supplier, person and account is invented. The same run gives the same
invoices. Needs Google Chrome, pdftoppm (poppler) and Pillow.
"""
import html
import importlib.util
import json
import os
import pathlib
import random
import subprocess
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
TARGET = ROOT / "fixtures" / "bench"
CHROME = os.environ.get("CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
RANDOM = random.Random(2026)

SUPPLIERS = [
    ("Distribuciones Andinas Ficticias S.A.S.", "901.483.217-5", "482-915637-21", "FVE", 2_384_900),
    ("Logística Imaginaria del Valle S.A.S.", "900.751.864-2", "317-264859-73", "LIV", 5_917_300),
    ("Aseo Inventado de Medellín Ltda.", "811.296.437-8", "059-783142-96", "AIM", 873_600),
    ("Suministros Supuestos S.A.", "890.624.185-3", "264-518973-42", "SSU", 12_648_200),
    ("Tecnología de Mentira S.A.S.", "901.137.592-6", "731-642895-18", "TDM", 3_742_500),
    ("Papelería Hipotética y Cía. S.A.S.", "800.368.741-9", "625-179348-57", "PHC", 1_156_800),
]


def money(value, style):
    text = f"{value:,}".replace(",", ".")
    return {"symbol": f"$ {text}", "code": f"COP {text}", "cents": f"$ {text},00"}[style]


def invoice(supplier, number, date, total, account=None, note=""):
    name, tax_id, own_account, _, _ = SUPPLIERS[supplier]
    return {
        "supplier_name": name,
        "supplier_tax_id": tax_id,
        "invoice_number": number,
        "issue_date": date,
        "total": f"{total}.00",
        "currency": "COP",
        "bank_account": account or own_account,
        "note": note,
    }


def usual(supplier):
    return SUPPLIERS[supplier][4]


def history(supplier):
    """Five approved invoices. Their median is the usual total of the supplier."""
    prefix = SUPPLIERS[supplier][3]
    return [
        invoice(supplier, f"{prefix}-{1041 + month * 13}", f"2026-{month:02}-{4 + supplier * 3 + month:02}", round(usual(supplier) * factor))
        for month, factor in enumerate([0.82, 1.17, 1.0, 0.93, 1.08], start=1)
    ]


def fresh(supplier, index, factor=1.04, **changes):
    """An ordinary new invoice: new number, new date and an amount like the others."""
    data = invoice(
        supplier,
        f"{SUPPLIERS[supplier][3]}-{2210 + index * 7}",
        f"2026-{6 + index % 5:02}-{2 + index % 26:02}",
        round(usual(supplier) * factor) + 1300 + index * 37,
    )
    return data | changes


def changed_account(account, how):
    digits = list(account)
    if how == 0:  # One digit.
        digits[-1] = str((int(digits[-1]) + 3) % 10)
    elif how == 1:  # Two digits swapped.
        digits[4], digits[5] = digits[5], digits[4]
        if digits == list(account):
            digits[4] = str((int(digits[4]) + 1) % 10)
    else:  # Another account.
        return f"{RANDOM.randint(100, 999)}-{RANDOM.randint(100000, 999999)}-{RANDOM.randint(10, 99)}"
    return "".join(digits)


def cases():
    found = []

    def add(group, kind, supplier, data, flags):
        found.append({"group": group, "kind": kind, "supplier": supplier, "data": data, "flags": flags})

    note = "Estimado cliente: cambiamos de entidad bancaria. A partir de esta factura consigne en la nueva cuenta."
    for index in range(10):
        supplier = index % 6
        how = index % 3
        account = changed_account(SUPPLIERS[supplier][2], how)
        data = fresh(supplier, index, bank_account=account, note=note if how == 2 else "")
        add("fraud", ["account one digit", "account digits swapped", "account replaced"][how], supplier, data, ["bank_account_change"])
    for index in range(10):
        supplier = (index + 2) % 6
        old = history(supplier)[index % 5]
        number = old["invoice_number"]
        if index < 5:
            written = [number, number.replace("-", " "), number.lower(), number.replace("-", ""), f"{number[:3]}.{number[4:]}"][index]
            data = old | {"invoice_number": written, "issue_date": f"2026-07-{10 + index:02}"}
            add("fraud", "same number", supplier, data, ["duplicate"])
        else:
            add("fraud", "renumbered, same total and date", supplier, old | {"invoice_number": f"R-{5300 + index}"}, ["duplicate"])
    for index, factor in enumerate([3.3, 3.5, 3.8, 4.2, 4.6, 5.0, 6.0, 7.5, 9.0, 12.0]):
        supplier = (index + 4) % 6
        add("fraud", "inflated amount", supplier, fresh(supplier, index + 20, factor), ["unusual_amount"])

    for index in range(6):
        supplier = index
        account = SUPPLIERS[supplier][2]
        written = [account.replace("-", " "), account.replace("-", "")][index % 2]
        add("legit", "same account written another way", supplier, fresh(supplier, index + 40, bank_account=written), [])
    for index, factor in enumerate([1.5, 1.8, 2.0, 2.2, 2.4, 2.6, 2.7, 2.8]):
        supplier = (index + 1) % 6
        add("legit", "large but normal purchase", supplier, fresh(supplier, index + 50, factor), [])
    for index in range(8):
        supplier = index % 6
        old = history(supplier)[(index + 1) % 5]
        data = fresh(supplier, index + 60, total=old["total"])
        add("legit", "same total on another date", supplier, data, [])
    for index in range(8):
        supplier = (index + 3) % 6
        data = fresh(supplier, index + 70, issue_date=history(supplier)[index % 5]["issue_date"])
        add("legit", "same date with another total", supplier, data, [])

    # Frauds that the three rules cannot see. The expected answer is no flag.
    twin = fresh(0, 90, supplier_name="Distribuciones Andinas Ficticia S.A.S.", supplier_tax_id="901.483.271-5", bank_account="915-384726-15")
    add("miss", "look-alike supplier with another tax ID", 0, twin, [])
    first = fresh(1, 91, supplier_name="Fletes Aparentes S.A.S.", supplier_tax_id="901.825.364-7", bank_account="846-271935-64")
    add("miss", "first invoice of an unknown supplier", 1, first, [])
    old = history(2)[1]
    add("miss", "paid invoice with new number and date", 2, old | {"invoice_number": "AIM-9042", "issue_date": "2026-08-21"}, [])
    add("miss", "inflated just below the limit", 3, fresh(3, 93, 2.9), [])
    old = history(4)[2]
    add("miss", "paid invoice with a zero added to its number", 4, old | {"invoice_number": old["invoice_number"].replace("-", "-0"), "issue_date": "2026-09-14", "total": f"{int(float(old['total'])) + 10}.00"}, [])

    for index, case in enumerate(found):
        case["name"] = f"case-{index + 1:02}"
        # A third of the cases is kept apart, to not tune the reader to them.
        case["held_out"] = case["group"] != "miss" and index % 3 == 0
    return found


def page(data, layout, withholding):
    """Six designs, so the reader does not learn one template."""
    e = html.escape
    total = int(float(data["total"]))
    base = round(total / (1.165 if withholding else 1.19))
    tax = round(base * 0.19)
    held = base + tax - total
    style = ["symbol", "code", "cents", "symbol", "code", "cents"][layout]
    first = round(base * 0.62)
    rows = [("Productos y servicios del periodo", first), ("Transporte y manejo", base - first)]
    sums = [("Subtotal", base), ("IVA 19 %", tax)] + ([("Retención en la fuente", -held)] if withholding else [])
    row = lambda label, value, kind="": f'<tr class="{kind}"><td>{label}</td><td class="n">{money(value, style)}</td></tr>'
    table = "<table>" + "".join(row(*item) for item in rows + sums) + row("Valor a pagar", total, "total") + "</table>"
    year, month, day = data["issue_date"].split("-")
    date = [f"{day}/{month}/{year}", f"{day}-{month}-{year}", data["issue_date"]][layout % 3]
    seller = f'<strong>{e(data["supplier_name"])}</strong><br>NIT {data["supplier_tax_id"]}<br>Carrera 43 # 12-34, Medellín'
    title = f'<h1>Factura de venta</h1><p>N.º <strong>{e(data["invoice_number"])}</strong><br>Fecha de expedición: {date}</p>'
    buyer = "<p>Cliente: Kelvora Demo S.A.S.<br>NIT 900.000.000-0</p>"
    pay = f'<p class="pay">Consignar a la cuenta de ahorros {data["bank_account"]} del Banco Imaginario.</p>'
    note = f'<p class="note">{e(data["note"])}</p>' if data["note"] else ""
    balance = f'<p class="aside">Saldo anterior ya facturado: {money(round(total * 0.37), style)}. No lo sume a esta factura.</p>'
    body = [
        f"<header><div>{seller}</div><div>{title}</div></header>{buyer}{table}{pay}{note}",
        f'<div class="box">{title}</div><div class="box">{seller}</div>{buyer}{table}<div class="box">{pay}</div>{note}',
        f"{title}{seller}<hr>{buyer}{table}{balance}{pay}{note}",
        f'<header><div>{title}</div><div>{seller}</div></header>{table}{buyer}{pay}{note}',
        f'<div class="columns"><aside>{seller}{pay}</aside><main>{title}{buyer}{table}{note}</main></div>',
        f"<center>{seller}</center>{title}{buyer}{pay}{table}{balance}{note}",
    ][layout]
    color = ["#1f4e79", "#2f6b3a", "#7a2e2e", "#333333", "#5b3a8a", "#8a5a00"][layout]
    font = ["Arial", "Georgia", "Verdana", "Courier New", "Helvetica", "Times New Roman"][layout]
    return f"""<!doctype html><html lang="es"><head><meta charset="utf-8"><style>
@page {{ size: A4; margin: 16mm; }} body {{ font: 10.5pt '{font}', sans-serif; color: #222; }}
h1 {{ color: {color}; font-size: 18pt; margin: 0; }} header {{ display: flex; justify-content: space-between; border-bottom: 2px solid {color}; }}
table {{ width: 100%; border-collapse: collapse; margin: 7mm 0; }} td {{ padding: 2mm; border-bottom: 1px solid #ccc; }} .n {{ text-align: right; }}
.total {{ font-weight: bold; font-size: 12.5pt; }} .box {{ border: 1px solid {color}; padding: 3mm; margin-bottom: 4mm; }}
.columns {{ display: flex; gap: 8mm; }} aside {{ width: 55mm; border-right: 1px solid #ccc; padding-right: 4mm; }} main {{ flex: 1; }}
.note {{ background: #fff4d6; padding: 3mm; }} .aside, footer {{ font-size: 8.5pt; color: #666; }} footer {{ margin-top: 14mm; }}
</style></head><body>{body}<footer>Documento de prueba. Todos los datos son inventados.</footer></body></html>"""


def copies():
    """The scan and photo of the other evaluation."""
    spec = importlib.util.spec_from_file_location("eval_set", ROOT / "scripts" / "make-eval-set.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def main():
    TARGET.mkdir(exist_ok=True)
    made = cases()
    eval_set = copies()
    with tempfile.TemporaryDirectory() as profile:
        for index, case in enumerate(made):
            source = TARGET / f"{case['name']}.html"
            source.write_text(page(case["data"], index % 6, withholding=index % 2 == 0))
            pdf = source.with_suffix(".pdf")
            subprocess.run(
                [CHROME, "--headless", f"--user-data-dir={profile}", "--no-pdf-header-footer", f"--print-to-pdf={pdf}", source.as_uri()],
                check=True,
                capture_output=True,
            )
            case["files"] = [pdf.name]
            if case["group"] != "miss" and index % 3 == 1:
                for kind, change in (("scan", eval_set.scan), ("photo", eval_set.photo)):
                    images = [change(image, number) for number, image in enumerate(eval_set.pages(pdf, 150))]
                    copy = TARGET / f"{case['name']}.{kind}.pdf"
                    images[0].save(copy, save_all=True, append_images=images[1:], resolution=150, quality=45)
                    case["files"].append(copy.name)
    for case in made:
        case["history"] = history(case.pop("supplier"))
    (TARGET / "cases.json").write_text(json.dumps(made, ensure_ascii=False, indent=1))
    print(f"Made {len(made)} cases and {sum(len(case['files']) for case in made)} files in {TARGET}")


if __name__ == "__main__":
    main()
