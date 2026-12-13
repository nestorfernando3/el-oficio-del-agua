"""Paleta y fábrica de materiales Principled BSDF compatibles con Blender 3.6 LTS y 4.x.

Todos los colores sRGB siguen Direccion.md y game.js de `oficio-del-agua`, convertidos
con precisión a espacio lineal (IEC 61966-2-1) para Principled BSDF y exportación glTF 2.0
sin nodos exclusivos de Cycles ni texturas externas.
"""

from __future__ import annotations

from typing import Dict, Iterable, Optional, Tuple


def srgb_channel_to_linear(channel: float) -> float:
    """Convierte un canal sRGB [0, 1] a espacio lineal para Blender/glTF."""
    c = max(0.0, min(1.0, float(channel)))
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


def hex_to_linear_rgba(hex_color: str, alpha: float = 1.0) -> Tuple[float, float, float, float]:
    """Convierte '#RRGGBB' sRGB a tupla RGBA lineal (r, g, b, a)."""
    h = hex_color.strip().lstrip("#")
    if len(h) != 6:
        raise ValueError(f"Color hexadecimal inválido: {hex_color!r}")
    r = srgb_channel_to_linear(int(h[0:2], 16) / 255.0)
    g = srgb_channel_to_linear(int(h[2:4], 16) / 255.0)
    b = srgb_channel_to_linear(int(h[4:6], 16) / 255.0)
    return (r, g, b, max(0.0, min(1.0, float(alpha))))


# Especificación PBR de materiales compartidos por toda la biblioteca arquitectónica.
# Campos: hex (sRGB), roughness, metallic, specular, coat, emission_hex, emission_strength,
#         alpha, double_sided, game_texture_hint (opcional para integración posterior).
MATERIAL_DEFS: Dict[str, Dict[str, object]] = {
    # --- Estucos y revoques ---
    "estuco_marfil": {
        "hex": "#FFEBC2",
        "roughness": 0.88,
        "metallic": 0.0,
        "specular": 0.25,
        "game_texture_hint": "rough_plaster_03",
    },
    "estuco_arena": {
        "hex": "#E6AC64",
        "roughness": 0.88,
        "metallic": 0.0,
        "specular": 0.25,
        "game_texture_hint": "rough_plaster_03",
    },
    "estuco_crema_calida": {
        "hex": "#FFE3B4",
        "roughness": 0.87,
        "metallic": 0.0,
        "specular": 0.26,
        "game_texture_hint": "rough_plaster_03",
    },
    "estuco_durazno": {
        "hex": "#F5D0A2",
        "roughness": 0.87,
        "metallic": 0.0,
        "specular": 0.25,
        "game_texture_hint": "rough_plaster_03",
    },
    "estuco_bahareque": {
        "hex": "#D9AE73",
        "roughness": 0.93,
        "metallic": 0.0,
        "specular": 0.20,
        "game_texture_hint": "rough_plaster_03",
    },
    # --- Zócalos y carpintería pintada ---
    "barro_cocido": {
        "hex": "#B85232",
        "roughness": 0.84,
        "metallic": 0.0,
        "specular": 0.28,
        "game_texture_hint": "rough_plaster_03",
    },
    "zocalo_terracota": {
        "hex": "#983826",
        "roughness": 0.84,
        "metallic": 0.0,
        "specular": 0.28,
        "game_texture_hint": "rough_plaster_03",
    },
    "zocalo_rosa_caribe": {
        "hex": "#B44A3E",
        "roughness": 0.82,
        "metallic": 0.0,
        "specular": 0.30,
        "game_texture_hint": "rough_plaster_03",
    },
    "azul_verdoso": {
        "hex": "#14605D",
        "roughness": 0.68,
        "metallic": 0.0,
        "specular": 0.38,
        "game_texture_hint": "wood_table_worn",
    },
    "azul_petroleo": {
        "hex": "#20677B",
        "roughness": 0.68,
        "metallic": 0.0,
        "specular": 0.38,
        "game_texture_hint": "wood_table_worn",
    },
    "verde_palma_carpinteria": {
        "hex": "#2E6D4E",
        "roughness": 0.70,
        "metallic": 0.0,
        "specular": 0.36,
        "game_texture_hint": "wood_table_worn",
    },
    # --- Cubiertas de teja y palma ---
    "teja_clara": {
        "hex": "#CF7A3C",
        "roughness": 0.80,
        "metallic": 0.0,
        "specular": 0.32,
        "game_texture_hint": "clay_roof_tiles_02",
    },
    "teja_media": {
        "hex": "#B24A26",
        "roughness": 0.82,
        "metallic": 0.0,
        "specular": 0.30,
        "game_texture_hint": "clay_roof_tiles_02",
    },
    "teja_oscura": {
        "hex": "#8C3A20",
        "roughness": 0.84,
        "metallic": 0.0,
        "specular": 0.28,
        "game_texture_hint": "clay_roof_tiles_02",
    },
    "paja_palma": {
        "hex": "#C29B56",
        "roughness": 0.94,
        "metallic": 0.0,
        "specular": 0.16,
    },
    "paja_palma_sombra": {
        "hex": "#9C783D",
        "roughness": 0.95,
        "metallic": 0.0,
        "specular": 0.14,
    },
    # --- Maderas ---
    "madera_cedro": {
        "hex": "#68391F",
        "roughness": 0.76,
        "metallic": 0.0,
        "specular": 0.32,
        "game_texture_hint": "wood_table_worn",
    },
    "madera_clara": {
        "hex": "#B5793E",
        "roughness": 0.78,
        "metallic": 0.0,
        "specular": 0.30,
        "game_texture_hint": "wood_table_worn",
    },
    "madera_miel": {
        "hex": "#CC9152",
        "roughness": 0.75,
        "metallic": 0.0,
        "specular": 0.32,
        "game_texture_hint": "wood_table_worn",
    },
    "madera_oscura": {
        "hex": "#452719",
        "roughness": 0.80,
        "metallic": 0.0,
        "specular": 0.28,
        "game_texture_hint": "wood_table_worn",
    },
    "abrazadera_arena": {
        "hex": "#E1AD65",
        "roughness": 0.74,
        "metallic": 0.0,
        "specular": 0.30,
    },
    # --- Mampostería, ladrillo y piedra ---
    "ladrillo_claro": {
        "hex": "#D6894A",
        "roughness": 0.88,
        "metallic": 0.0,
        "specular": 0.24,
    },
    "ladrillo_cocido": {
        "hex": "#B45934",
        "roughness": 0.89,
        "metallic": 0.0,
        "specular": 0.24,
    },
    "piedra_canto": {
        "hex": "#D9CEB8",
        "roughness": 0.86,
        "metallic": 0.0,
        "specular": 0.28,
    },
    "piedra_rio_oscura": {
        "hex": "#9B968A",
        "roughness": 0.88,
        "metallic": 0.0,
        "specular": 0.26,
    },
    "sombra_interior": {
        "hex": "#2E1E1D",
        "roughness": 0.96,
        "metallic": 0.0,
        "specular": 0.10,
    },
    # --- Metales, cuero, cuerdas y textiles ---
    "bronce_dorado": {
        "hex": "#D69C2E",
        "roughness": 0.36,
        "metallic": 0.82,
        "specular": 0.55,
    },
    "oro_vivo": {
        "hex": "#FFBB14",
        "roughness": 0.32,
        "metallic": 0.85,
        "specular": 0.60,
    },
    "hierro_forjado": {
        "hex": "#2C292A",
        "roughness": 0.48,
        "metallic": 0.78,
        "specular": 0.50,
    },
    "cuero_curtido": {
        "hex": "#8E4B28",
        "roughness": 0.66,
        "metallic": 0.0,
        "specular": 0.38,
    },
    "cuerda_fique": {
        "hex": "#C9A875",
        "roughness": 0.94,
        "metallic": 0.0,
        "specular": 0.15,
    },
    "tela_marfil": {
        "hex": "#F9EBD0",
        "roughness": 0.90,
        "metallic": 0.0,
        "specular": 0.18,
    },
    "tela_ambar": {
        "hex": "#EEB447",
        "roughness": 0.88,
        "metallic": 0.0,
        "specular": 0.20,
    },
    "tela_turquesa": {
        "hex": "#3F9992",
        "roughness": 0.88,
        "metallic": 0.0,
        "specular": 0.20,
    },
    "tela_roja_mercado": {
        "hex": "#BC4325",
        "roughness": 0.86,
        "metallic": 0.0,
        "specular": 0.20,
    },
    # --- Detalles de agua, vidrio, tierra, frutas y oficios ---
    "agua_pozo": {
        "hex": "#104F4D",
        "roughness": 0.16,
        "metallic": 0.05,
        "specular": 0.65,
        "coat": 0.40,
    },
    "vidrio_farol_ambar": {
        "hex": "#FFD46B",
        "roughness": 0.22,
        "metallic": 0.0,
        "specular": 0.55,
        "emission_hex": "#FFBD42",
        "emission_strength": 1.65,
    },
    "tierra_maceta": {
        "hex": "#4E3222",
        "roughness": 0.96,
        "metallic": 0.0,
        "specular": 0.12,
    },
    "fruta_naranja": {
        "hex": "#EB8B22",
        "roughness": 0.56,
        "metallic": 0.0,
        "specular": 0.42,
    },
    "fruta_mango": {
        "hex": "#D6491E",
        "roughness": 0.52,
        "metallic": 0.0,
        "specular": 0.44,
    },
    "fruta_limon": {
        "hex": "#829A22",
        "roughness": 0.54,
        "metallic": 0.0,
        "specular": 0.42,
    },
    "cesto_mimbre": {
        "hex": "#C89754",
        "roughness": 0.90,
        "metallic": 0.0,
        "specular": 0.20,
    },
    "jabon_crema": {
        "hex": "#F2DFBA",
        "roughness": 0.62,
        "metallic": 0.0,
        "specular": 0.35,
    },
    "plata_taller": {
        "hex": "#C8CDD2",
        "roughness": 0.24,
        "metallic": 0.92,
        "specular": 0.65,
    },
}


def set_bsdf_input(bsdf, candidate_names: Iterable[str], value) -> bool:
    """Asigna un socket de Principled BSDF tolerando renombres entre Blender 3.6 LTS y 4.x."""
    inputs = bsdf.inputs
    for name in candidate_names:
        if name in inputs:
            inputs[name].default_value = value
            return True
    return False


def get_or_create_material(bpy_mod, key: str):
    """Obtiene o crea un material Principled BSDF limpio y exportable a glTF 2.0."""
    if key not in MATERIAL_DEFS:
        raise KeyError(f"Material desconocido en paleta: {key!r}")
    mat_name = f"mat_{key}"
    existing = bpy_mod.data.materials.get(mat_name)
    if existing is not None:
        return existing

    spec = MATERIAL_DEFS[key]
    mat = bpy_mod.data.materials.new(name=mat_name)
    if hasattr(mat, "use_nodes"):
        mat.use_nodes = True
    if hasattr(mat, "use_backface_culling"):
        mat.use_backface_culling = not bool(spec.get("double_sided", False))

    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    output_node = nodes.new(type="ShaderNodeOutputMaterial")
    output_node.location = (300, 0)

    bsdf = nodes.new(type="ShaderNodeBsdfPrincipled")
    bsdf.location = (0, 0)
    links.new(bsdf.outputs["BSDF"], output_node.inputs["Surface"])

    rgba = hex_to_linear_rgba(str(spec["hex"]), float(spec.get("alpha", 1.0)))
    set_bsdf_input(bsdf, ("Base Color",), rgba)
    set_bsdf_input(bsdf, ("Metallic",), float(spec.get("metallic", 0.0)))
    set_bsdf_input(bsdf, ("Roughness",), float(spec.get("roughness", 0.8)))

    if "specular" in spec:
        set_bsdf_input(
            bsdf,
            ("Specular IOR Level", "Specular"),
            float(spec["specular"]),
        )
    if "coat" in spec:
        set_bsdf_input(
            bsdf,
            ("Coat Weight", "Clearcoat"),
            float(spec["coat"]),
        )
    if "subsurface" in spec:
        set_bsdf_input(
            bsdf,
            ("Subsurface Weight", "Subsurface"),
            float(spec["subsurface"]),
        )
    if "emission_hex" in spec:
        em_rgba = hex_to_linear_rgba(str(spec["emission_hex"]), 1.0)
        set_bsdf_input(bsdf, ("Emission Color", "Emission"), em_rgba)
        set_bsdf_input(
            bsdf,
            ("Emission Strength",),
            float(spec.get("emission_strength", 1.0)),
        )

    alpha = float(spec.get("alpha", 1.0))
    if alpha < 0.999:
        set_bsdf_input(bsdf, ("Alpha",), alpha)
        if hasattr(mat, "blend_method"):
            mat.blend_method = "BLEND"

    # Color de viewport para inspección rápida en Blender Solid View
    mat.diffuse_color = rgba
    return mat


def get_material_metadata(key: str) -> Dict[str, Optional[object]]:
    """Devuelve metadatos resumidos del material para auditoría/manifiesto."""
    spec = MATERIAL_DEFS[key]
    return {
        "name": f"mat_{key}",
        "hex": spec["hex"],
        "roughness": spec.get("roughness", 0.8),
        "metallic": spec.get("metallic", 0.0),
        "game_texture_hint": spec.get("game_texture_hint"),
    }
