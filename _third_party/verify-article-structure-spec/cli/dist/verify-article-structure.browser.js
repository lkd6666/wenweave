"use strict";
var VerifyArticleStructure = (() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var __async = (__this, __arguments, generator) => {
    return new Promise((resolve, reject) => {
      var fulfilled = (value) => {
        try {
          step(generator.next(value));
        } catch (e) {
          reject(e);
        }
      };
      var rejected = (value) => {
        try {
          step(generator.throw(value));
        } catch (e) {
          reject(e);
        }
      };
      var step = (x) => x.done ? resolve(x.value) : Promise.resolve(x.value).then(fulfilled, rejected);
      step((generator = generator.apply(__this, __arguments)).next());
    });
  };

  // node_modules/mp-darkmode/dist/darkmode.min.js
  var require_darkmode_min = __commonJS({
    "node_modules/mp-darkmode/dist/darkmode.min.js"(exports, module) {
      !function(t, e) {
        "object" == typeof exports && "object" == typeof module ? module.exports = e() : "function" == typeof define && define.amd ? define("Darkmode", [], e) : "object" == typeof exports ? exports.Darkmode = e() : t.Darkmode = e();
      }(self, function() {
        return function() {
          var t = { 15: function(t2) {
            "use strict";
            t2.exports = EvalError;
          }, 34: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(4901);
            t2.exports = function(t3) {
              return "object" == typeof t3 ? null !== t3 : n2(t3);
            };
          }, 98: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(1953);
            t2.exports = function(t3) {
              if (null == t3) throw new n2(arguments.length > 0 && arguments[1] || "Cannot call method on " + t3);
              return t3;
            };
          }, 113: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6518), o = r2(9213).find, i = r2(6469), a = "find", u = true;
            a in [] && Array(1)[a](function() {
              u = false;
            }), n2({ target: "Array", proto: true, forced: u }, { find: function(t3) {
              return o(this, t3, arguments.length > 1 ? arguments[1] : void 0);
            } }), i(a);
          }, 157: function(t2) {
            "use strict";
            t2.exports = Error;
          }, 283: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9504), o = r2(9039), i = r2(4901), a = r2(9297), u = r2(3724), c = r2(350).CONFIGURABLE, s = r2(3706), l = r2(1181), f = l.enforce, p = l.get, h = String, y = Object.defineProperty, d = n2("".slice), g = n2("".replace), v = n2([].join), m = u && !o(function() {
              return 8 !== y(function() {
              }, "length", { value: 8 }).length;
            }), b = String(String).split("String"), w = t2.exports = function(t3, e3, r3) {
              "Symbol(" === d(h(e3), 0, 7) && (e3 = "[" + g(h(e3), /^Symbol\(([^)]*)\).*$/, "$1") + "]"), r3 && r3.getter && (e3 = "get " + e3), r3 && r3.setter && (e3 = "set " + e3), (!a(t3, "name") || c && t3.name !== e3) && (u ? y(t3, "name", { value: e3, configurable: true }) : t3.name = e3), m && r3 && a(r3, "arity") && t3.length !== r3.arity && y(t3, "length", { value: r3.arity });
              try {
                r3 && a(r3, "constructor") && r3.constructor ? u && y(t3, "prototype", { writable: false }) : t3.prototype && (t3.prototype = void 0);
              } catch (t4) {
              }
              var n3 = f(t3);
              return a(n3, "source") || (n3.source = v(b, "string" == typeof e3 ? e3 : "")), t3;
            };
            Function.prototype.toString = w(function() {
              return i(this) && p(this).source || s(this);
            }, "toString");
          }, 298: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(2195), o = r2(5397), i = r2(8480).f, a = r2(7680), u = "object" == typeof window && window && Object.getOwnPropertyNames ? Object.getOwnPropertyNames(window) : [];
            t2.exports.f = function(t3) {
              return u && "Window" === n2(t3) ? function(t4) {
                try {
                  return i(t4);
                } catch (t5) {
                  return a(u);
                }
              }(t3) : i(o(t3));
            };
          }, 350: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(3724), o = r2(9297), i = Function.prototype, a = n2 && Object.getOwnPropertyDescriptor, u = o(i, "name"), c = u && "something" === function() {
            }.name, s = u && (!n2 || n2 && a(i, "name").configurable);
            t2.exports = { EXISTS: u, PROPER: c, CONFIGURABLE: s };
          }, 377: function(t2, e2, r2) {
            "use strict";
            function n2(t3) {
              return n2 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, n2(t3);
            }
            var o = "undefined" != typeof Symbol && Symbol, i = r2(4379);
            t2.exports = function() {
              return "function" == typeof o && "function" == typeof Symbol && "symbol" === n2(o("foo")) && "symbol" === n2(Symbol("bar")) && i();
            };
          }, 397: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(7751);
            t2.exports = n2("document", "documentElement");
          }, 421: function(t2) {
            "use strict";
            t2.exports = {};
          }, 511: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(788), o = TypeError;
            t2.exports = function(t3) {
              if (n2(t3)) throw new o("The method doesn't accept regular expressions");
              return t3;
            };
          }, 533: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9504), o = r2(8014), i = r2(655), a = r2(2333), u = r2(7750), c = n2(a), s = n2("".slice), l = Math.ceil, f = function(t3) {
              return function(e3, r3, n3) {
                var a2 = i(u(e3)), f2 = o(r3), p = a2.length;
                if (f2 <= p) return a2;
                var h, y, d = void 0 === n3 ? " " : i(n3);
                return "" === d ? a2 : ((y = c(d, l((h = f2 - p) / d.length))).length > h && (y = s(y, 0, h)), t3 ? a2 + y : y + a2);
              };
            };
            t2.exports = { start: f(false), end: f(true) };
          }, 616: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9039);
            t2.exports = !n2(function() {
              var t3 = function() {
              }.bind();
              return "function" != typeof t3 || t3.hasOwnProperty("prototype");
            });
          }, 655: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6955), o = String;
            t2.exports = function(t3) {
              if ("Symbol" === n2(t3)) throw new TypeError("Cannot convert a Symbol value to a string");
              return o(t3);
            };
          }, 679: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(1625), o = TypeError;
            t2.exports = function(t3, e3) {
              if (n2(e3, t3)) return t3;
              throw new o("Incorrect invocation");
            };
          }, 687: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(4913).f, o = r2(9297), i = r2(8227)("toStringTag");
            t2.exports = function(t3, e3, r3) {
              t3 && !r3 && (t3 = t3.prototype), t3 && !o(t3, i) && n2(t3, i, { configurable: true, value: e3 });
            };
          }, 741: function(t2) {
            "use strict";
            var e2 = Math.ceil, r2 = Math.floor;
            t2.exports = Math.trunc || function(t3) {
              var n2 = +t3;
              return (n2 > 0 ? r2 : e2)(n2);
            };
          }, 757: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(7751), o = r2(4901), i = r2(1625), a = r2(7040), u = Object;
            t2.exports = a ? function(t3) {
              return "symbol" == typeof t3;
            } : function(t3) {
              var e3 = n2("Symbol");
              return o(e3) && i(e3.prototype, u(t3));
            };
          }, 788: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(34), o = r2(2195), i = r2(8227)("match");
            t2.exports = function(t3) {
              var e3;
              return n2(t3) && (void 0 !== (e3 = t3[i]) ? !!e3 : "RegExp" === o(t3));
            };
          }, 863: function(t2, e2, r2) {
            "use strict";
            var n2 = Function.prototype.call, o = Object.prototype.hasOwnProperty, i = r2(5465);
            t2.exports = i.call(n2, o);
          }, 974: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(4722), o = r2(5509), i = r2(8037);
            t2.exports = function(t3, e3) {
              var r3 = n2(t3), a = o(e3);
              return i(r3, a);
            };
          }, 986: function(t2, e2, r2) {
            "use strict";
            function n2(t3) {
              return n2 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, n2(t3);
            }
            var o = r2(4491), i = "function" == typeof Symbol && "symbol" === n2(Symbol("foo")), a = Object.prototype.toString, u = Array.prototype.concat, c = r2(3423), s = r2(6698)(), l = function(t3, e3, r3, n3) {
              if (e3 in t3) {
                if (true === n3) {
                  if (t3[e3] === r3) return;
                } else if ("function" != typeof (o2 = n3) || "[object Function]" !== a.call(o2) || !n3()) return;
              }
              var o2;
              s ? c(t3, e3, r3, true) : c(t3, e3, r3);
            }, f = function(t3, e3) {
              var r3 = arguments.length > 2 ? arguments[2] : {}, n3 = o(e3);
              i && (n3 = u.call(n3, Object.getOwnPropertySymbols(e3)));
              for (var a2 = 0; a2 < n3.length; a2 += 1) l(t3, n3[a2], e3[n3[a2]], r3[n3[a2]]);
            };
            f.supportsDescriptors = !!s, t2.exports = f;
          }, 1072: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(1828), o = r2(8727);
            t2.exports = Object.keys || function(t3) {
              return n2(t3, o);
            };
          }, 1088: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6518), o = r2(9565), i = r2(6395), a = r2(350), u = r2(4901), c = r2(3994), s = r2(2787), l = r2(2967), f = r2(687), p = r2(6699), h = r2(6840), y = r2(8227), d = r2(6269), g = r2(7657), v = a.PROPER, m = a.CONFIGURABLE, b = g.IteratorPrototype, w = g.BUGGY_SAFARI_ITERATORS, S = y("iterator"), O = "keys", M = "values", x = "entries", _ = function() {
              return this;
            };
            t2.exports = function(t3, e3, r3, a2, y2, g2, E) {
              c(r3, e3, a2);
              var j, k, C, A = function(t4) {
                if (t4 === y2 && I) return I;
                if (!w && t4 && t4 in R) return R[t4];
                switch (t4) {
                  case O:
                  case M:
                  case x:
                    return function() {
                      return new r3(this, t4);
                    };
                }
                return function() {
                  return new r3(this);
                };
              }, P = e3 + " Iterator", T = false, R = t3.prototype, B = R[S] || R["@@iterator"] || y2 && R[y2], I = !w && B || A(y2), D = "Array" === e3 && R.entries || B;
              if (D && (j = s(D.call(new t3()))) !== Object.prototype && j.next && (i || s(j) === b || (l ? l(j, b) : u(j[S]) || h(j, S, _)), f(j, P, true, true), i && (d[P] = _)), v && y2 === M && B && B.name !== M && (!i && m ? p(R, "name", M) : (T = true, I = function() {
                return o(B, this);
              })), y2) if (k = { values: A(M), keys: g2 ? I : A(O), entries: A(x) }, E) for (C in k) (w || T || !(C in R)) && h(R, C, k[C]);
              else n2({ target: e3, proto: true, forced: w || T }, k);
              return i && !E || R[S] === I || h(R, S, I, { name: y2 }), d[e3] = I, k;
            };
          }, 1181: function(t2, e2, r2) {
            "use strict";
            var n2, o, i, a = r2(8622), u = r2(4576), c = r2(34), s = r2(6699), l = r2(9297), f = r2(7629), p = r2(6119), h = r2(421), y = "Object already initialized", d = u.TypeError, g = u.WeakMap;
            if (a || f.state) {
              var v = f.state || (f.state = new g());
              v.get = v.get, v.has = v.has, v.set = v.set, n2 = function(t3, e3) {
                if (v.has(t3)) throw new d(y);
                return e3.facade = t3, v.set(t3, e3), e3;
              }, o = function(t3) {
                return v.get(t3) || {};
              }, i = function(t3) {
                return v.has(t3);
              };
            } else {
              var m = p("state");
              h[m] = true, n2 = function(t3, e3) {
                if (l(t3, m)) throw new d(y);
                return e3.facade = t3, s(t3, m, e3), e3;
              }, o = function(t3) {
                return l(t3, m) ? t3[m] : {};
              }, i = function(t3) {
                return l(t3, m);
              };
            }
            t2.exports = { set: n2, get: o, has: i, enforce: function(t3) {
              return i(t3) ? o(t3) : n2(t3, {});
            }, getterFor: function(t3) {
              return function(e3) {
                var r3;
                if (!c(e3) || (r3 = o(e3)).type !== t3) throw new d("Incompatible receiver, " + t3 + " required");
                return r3;
              };
            } };
          }, 1226: function(t2) {
            "use strict";
            t2.exports = SyntaxError;
          }, 1240: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9504);
            t2.exports = n2(1.1.valueOf);
          }, 1291: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(741);
            t2.exports = function(t3) {
              var e3 = +t3;
              return e3 != e3 || 0 === e3 ? 0 : n2(e3);
            };
          }, 1296: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(4495);
            t2.exports = n2 && !!Symbol.for && !!Symbol.keyFor;
          }, 1367: function(t2, e2, r2) {
            "use strict";
            r2(6518)({ target: "Math", stat: true }, { log2: r2(7787) });
          }, 1392: function(t2, e2, r2) {
            "use strict";
            var n2, o = r2(6518), i = r2(7476), a = r2(7347).f, u = r2(8014), c = r2(655), s = r2(511), l = r2(7750), f = r2(1436), p = r2(6395), h = i("".slice), y = Math.min, d = f("startsWith");
            o({ target: "String", proto: true, forced: !(!p && !d && (n2 = a(String.prototype, "startsWith"), n2 && !n2.writable) || d) }, { startsWith: function(t3) {
              var e3 = c(l(this));
              s(t3);
              var r3 = c(t3), n3 = u(y(arguments.length > 1 ? arguments[1] : void 0, e3.length));
              return h(e3, n3, n3 + r3.length) === r3;
            } });
          }, 1415: function(t2, e2, r2) {
            "use strict";
            r2(2405);
          }, 1436: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(8227)("match");
            t2.exports = function(t3) {
              var e3 = /./;
              try {
                "/./"[t3](e3);
              } catch (r3) {
                try {
                  return e3[n2] = false, "/./"[t3](e3);
                } catch (t4) {
                }
              }
              return false;
            };
          }, 1469: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(7433);
            t2.exports = function(t3, e3) {
              return new (n2(t3))(0 === e3 ? 0 : e3);
            };
          }, 1510: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6518), o = r2(7751), i = r2(9297), a = r2(655), u = r2(5745), c = r2(1296), s = u("string-to-symbol-registry"), l = u("symbol-to-string-registry");
            n2({ target: "Symbol", stat: true, forced: !c }, { for: function(t3) {
              var e3 = a(t3);
              if (i(s, e3)) return s[e3];
              var r3 = o("Symbol")(e3);
              return s[e3] = r3, l[r3] = e3, r3;
            } });
          }, 1622: function(t2) {
            "use strict";
            t2.exports = "undefined" != typeof Reflect && Reflect.getPrototypeOf || null;
          }, 1625: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9504);
            t2.exports = n2({}.isPrototypeOf);
          }, 1699: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6518), o = r2(9504), i = r2(511), a = r2(7750), u = r2(655), c = r2(1436), s = o("".indexOf);
            n2({ target: "String", proto: true, forced: !c("includes") }, { includes: function(t3) {
              return !!~s(u(a(this)), u(i(t3)), arguments.length > 1 ? arguments[1] : void 0);
            } });
          }, 1828: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9504), o = r2(9297), i = r2(5397), a = r2(9617).indexOf, u = r2(421), c = n2([].push);
            t2.exports = function(t3, e3) {
              var r3, n3 = i(t3), s = 0, l = [];
              for (r3 in n3) !o(u, r3) && o(n3, r3) && c(l, r3);
              for (; e3.length > s; ) o(n3, r3 = e3[s++]) && (~a(l, r3) || c(l, r3));
              return l;
            };
          }, 1945: function(t2, e2, r2) {
            "use strict";
            function n2(t3) {
              return n2 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, n2(t3);
            }
            var o, i = r2(3190), a = r2(8082)(), u = r2(863), c = r2(3581);
            if (a) {
              var s = i("RegExp.prototype.exec"), l = {}, f = function() {
                throw l;
              }, p = { toString: f, valueOf: f };
              "symbol" === n2(Symbol.toPrimitive) && (p[Symbol.toPrimitive] = f), o = function(t3) {
                if (!t3 || "object" !== n2(t3)) return false;
                var e3 = c(t3, "lastIndex");
                if (!e3 || !u(e3, "value")) return false;
                try {
                  s(t3, p);
                } catch (t4) {
                  return t4 === l;
                }
              };
            } else {
              var h = i("Object.prototype.toString");
              o = function(t3) {
                return !(!t3 || "object" !== n2(t3) && "function" != typeof t3) && "[object RegExp]" === h(t3);
              };
            }
            t2.exports = o;
          }, 1951: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(8227);
            e2.f = n2;
          }, 1953: function(t2) {
            "use strict";
            t2.exports = TypeError;
          }, 1978: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(5465), o = r2(7052), i = r2(5118), a = r2(2069);
            t2.exports = a || n2.call(i, o);
          }, 2069: function(t2) {
            "use strict";
            t2.exports = "undefined" != typeof Reflect && Reflect && Reflect.apply;
          }, 2093: function(t2) {
            "use strict";
            function e2(t3) {
              return e2 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, e2(t3);
            }
            t2.exports = function(t3) {
              return "string" == typeof t3 || "symbol" === e2(t3);
            };
          }, 2104: function(t2) {
            "use strict";
            t2.exports = RangeError;
          }, 2106: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(283), o = r2(4913);
            t2.exports = function(t3, e3, r3) {
              return r3.get && n2(r3.get, e3, { getter: true }), r3.set && n2(r3.set, e3, { setter: true }), o.f(t3, e3, r3);
            };
          }, 2140: function(t2, e2, r2) {
            "use strict";
            var n2 = {};
            n2[r2(8227)("toStringTag")] = "z", t2.exports = "[object z]" === String(n2);
          }, 2195: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9504), o = n2({}.toString), i = n2("".slice);
            t2.exports = function(t3) {
              return i(o(t3), 8, -1);
            };
          }, 2211: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9039);
            t2.exports = !n2(function() {
              function t3() {
              }
              return t3.prototype.constructor = null, Object.getPrototypeOf(new t3()) !== t3.prototype;
            });
          }, 2333: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(1291), o = r2(655), i = r2(7750), a = RangeError, u = Math.floor;
            t2.exports = function(t3) {
              var e3 = o(i(this)), r3 = "", c = n2(t3);
              if (c < 0 || c === 1 / 0) throw new a("Wrong number of repetitions");
              for (; c > 0; (c = u(c / 2)) && (e3 += e3)) c % 2 && (r3 += e3);
              return r3;
            };
          }, 2357: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(3724), o = r2(9039), i = r2(9504), a = r2(2787), u = r2(1072), c = r2(5397), s = i(r2(8773).f), l = i([].push), f = n2 && o(function() {
              var t3 = /* @__PURE__ */ Object.create(null);
              return t3[2] = 2, !s(t3, 2);
            }), p = function(t3) {
              return function(e3) {
                for (var r3, o2 = c(e3), i2 = u(o2), p2 = f && null === a(o2), h = i2.length, y = 0, d = []; h > y; ) r3 = i2[y++], n2 && !(p2 ? r3 in o2 : s(o2, r3)) || l(d, t3 ? [r3, o2[r3]] : o2[r3]);
                return d;
              };
            };
            t2.exports = { entries: p(true), values: p(false) };
          }, 2360: function(t2, e2, r2) {
            "use strict";
            var n2, o = r2(8551), i = r2(6801), a = r2(8727), u = r2(421), c = r2(397), s = r2(4055), l = r2(6119), f = "prototype", p = "script", h = l("IE_PROTO"), y = function() {
            }, d = function(t3) {
              return "<" + p + ">" + t3 + "</" + p + ">";
            }, g = function(t3) {
              t3.write(d("")), t3.close();
              var e3 = t3.parentWindow.Object;
              return t3 = null, e3;
            }, v = function() {
              try {
                n2 = new ActiveXObject("htmlfile");
              } catch (t4) {
              }
              var t3, e3, r3;
              v = "undefined" != typeof document ? document.domain && n2 ? g(n2) : (e3 = s("iframe"), r3 = "java" + p + ":", e3.style.display = "none", c.appendChild(e3), e3.src = String(r3), (t3 = e3.contentWindow.document).open(), t3.write(d("document.F=Object")), t3.close(), t3.F) : g(n2);
              for (var o2 = a.length; o2--; ) delete v[f][a[o2]];
              return v();
            };
            u[h] = true, t2.exports = Object.create || function(t3, e3) {
              var r3;
              return null !== t3 ? (y[f] = o(t3), r3 = new y(), y[f] = null, r3[h] = t3) : r3 = v(), void 0 === e3 ? r3 : i.f(r3, e3);
            };
          }, 2405: function(t2, e2, r2) {
            "use strict";
            r2(6468)("Set", function(t3) {
              return function() {
                return t3(this, arguments.length ? arguments[0] : void 0);
              };
            }, r2(6938));
          }, 2446: function(t2, e2, r2) {
            "use strict";
            function n2(t3) {
              return n2 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, n2(t3);
            }
            var o = r2(3190), i = o("Date.prototype.getDay"), a = o("Object.prototype.toString"), u = r2(8082)();
            t2.exports = function(t3) {
              return "object" === n2(t3) && null !== t3 && (u ? function(t4) {
                try {
                  return i(t4), true;
                } catch (t5) {
                  return false;
                }
              }(t3) : "[object Date]" === a(t3));
            };
          }, 2529: function(t2) {
            "use strict";
            t2.exports = function(t3, e2) {
              return { value: t3, done: e2 };
            };
          }, 2623: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(974);
            t2.exports = function() {
              return Object.hasOwn || n2;
            };
          }, 2634: function() {
          }, 2652: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6080), o = r2(9565), i = r2(8551), a = r2(6823), u = r2(4209), c = r2(6198), s = r2(1625), l = r2(8563), f = r2(3085), p = r2(9539), h = TypeError, y = function(t3, e3) {
              this.stopped = t3, this.result = e3;
            }, d = y.prototype;
            t2.exports = function(t3, e3, r3) {
              var g, v, m, b, w, S, O, M = r3 && r3.that, x = !(!r3 || !r3.AS_ENTRIES), _ = !(!r3 || !r3.IS_RECORD), E = !(!r3 || !r3.IS_ITERATOR), j = !(!r3 || !r3.INTERRUPTED), k = n2(e3, M), C = function(t4) {
                var e4 = g;
                return g = void 0, e4 && p(e4, "normal"), new y(true, t4);
              }, A = function(t4) {
                return x ? (i(t4), j ? k(t4[0], t4[1], C) : k(t4[0], t4[1])) : j ? k(t4, C) : k(t4);
              };
              if (_) g = t3.iterator;
              else if (E) g = t3;
              else {
                if (!(v = f(t3))) throw new h(a(t3) + " is not iterable");
                if (u(v)) {
                  for (m = 0, b = c(t3); b > m; m++) if ((w = A(t3[m])) && s(d, w)) return w;
                  return new y(false);
                }
                g = l(t3, v);
              }
              for (S = _ ? t3.next : g.next; !(O = o(S, g)).done; ) {
                var P = O.value;
                try {
                  w = A(P);
                } catch (t4) {
                  if (!g) throw t4;
                  p(g, "throw", t4);
                }
                if ("object" == typeof w && w && s(d, w)) return w;
              }
              return new y(false);
            };
          }, 2675: function(t2, e2, r2) {
            "use strict";
            r2(6761), r2(1510), r2(7812), r2(3110), r2(9773);
          }, 2703: function(t2) {
            "use strict";
            var e2 = Object.prototype.toString, r2 = Math.max, n2 = function(t3, e3) {
              for (var r3 = [], n3 = 0; n3 < t3.length; n3 += 1) r3[n3] = t3[n3];
              for (var o = 0; o < e3.length; o += 1) r3[o + t3.length] = e3[o];
              return r3;
            };
            t2.exports = function(t3) {
              var o = this;
              if ("function" != typeof o || "[object Function]" !== e2.apply(o)) throw new TypeError("Function.prototype.bind called on incompatible " + o);
              for (var i, a = function(t4) {
                for (var e3 = [], r3 = 1, n3 = 0; r3 < t4.length; r3 += 1, n3 += 1) e3[n3] = t4[r3];
                return e3;
              }(arguments), u = r2(0, o.length - a.length), c = [], s = 0; s < u; s++) c[s] = "$" + s;
              if (i = Function("binder", "return function (" + function(t4) {
                for (var e3 = "", r3 = 0; r3 < t4.length; r3 += 1) e3 += t4[r3], r3 + 1 < t4.length && (e3 += ",");
                return e3;
              }(c) + "){ return binder.apply(this,arguments); }")(function() {
                if (this instanceof i) {
                  var e3 = o.apply(this, n2(a, arguments));
                  return Object(e3) === e3 ? e3 : this;
                }
                return o.apply(t3, n2(a, arguments));
              }), o.prototype) {
                var l = function() {
                };
                l.prototype = o.prototype, i.prototype = new l(), l.prototype = null;
              }
              return i;
            };
          }, 2744: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9039);
            t2.exports = !n2(function() {
              return Object.isExtensible(Object.preventExtensions({}));
            });
          }, 2777: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9565), o = r2(34), i = r2(757), a = r2(5966), u = r2(4270), c = r2(8227), s = TypeError, l = c("toPrimitive");
            t2.exports = function(t3, e3) {
              if (!o(t3) || i(t3)) return t3;
              var r3, c2 = a(t3, l);
              if (c2) {
                if (void 0 === e3 && (e3 = "default"), r3 = n2(c2, t3, e3), !o(r3) || i(r3)) return r3;
                throw new s("Can't convert object to primitive value");
              }
              return void 0 === e3 && (e3 = "number"), u(t3, e3);
            };
          }, 2787: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9297), o = r2(4901), i = r2(8981), a = r2(6119), u = r2(2211), c = a("IE_PROTO"), s = Object, l = s.prototype;
            t2.exports = u ? s.getPrototypeOf : function(t3) {
              var e3 = i(t3);
              if (n2(e3, c)) return e3[c];
              var r3 = e3.constructor;
              return o(r3) && e3 instanceof r3 ? r3.prototype : e3 instanceof s ? l : null;
            };
          }, 2796: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9039), o = r2(4901), i = /#|\.prototype\./, a = function(t3, e3) {
              var r3 = c[u(t3)];
              return r3 === l || r3 !== s && (o(e3) ? n2(e3) : !!e3);
            }, u = a.normalize = function(t3) {
              return String(t3).replace(i, ".").toLowerCase();
            }, c = a.data = {}, s = a.NATIVE = "N", l = a.POLYFILL = "P";
            t2.exports = a;
          }, 2839: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(4576).navigator, o = n2 && n2.userAgent;
            t2.exports = o ? String(o) : "";
          }, 2892: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9167), o = r2(9297), i = r2(1951), a = r2(4913).f;
            t2.exports = function(t3) {
              var e3 = n2.Symbol || (n2.Symbol = {});
              o(e3, t3) || a(e3, t3, { value: i.f(t3) });
            };
          }, 2903: function(t2) {
            "use strict";
            function e2(t3) {
              return e2 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, e2(t3);
            }
            t2.exports = function(t3) {
              return "string" == typeof t3 || "symbol" === e2(t3);
            };
          }, 2959: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(1953), o = r2(8657), i = r2(2093);
            t2.exports = function(t3, e3) {
              if (!i(e3)) throw new n2("Assertion failed: P is not a Property Key, got " + o(e3));
              return t3[e3];
            };
          }, 2967: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6706), o = r2(34), i = r2(7750), a = r2(3506);
            t2.exports = Object.setPrototypeOf || ("__proto__" in {} ? function() {
              var t3, e3 = false, r3 = {};
              try {
                (t3 = n2(Object.prototype, "__proto__", "set"))(r3, []), e3 = r3 instanceof Array;
              } catch (t4) {
              }
              return function(r4, n3) {
                return i(r4), a(n3), o(r4) ? (e3 ? t3(r4, n3) : r4.__proto__ = n3, r4) : r4;
              };
            }() : void 0);
          }, 3063: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(2839);
            t2.exports = /Version\/10(?:\.\d+){1,2}(?: [\w./]+)?(?: Mobile\/\w+)? Safari\//.test(n2);
          }, 3085: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(2195), o = r2(4117), i = r2(5966), a = r2(8227)("iterator"), u = Array.prototype;
            t2.exports = function(t3) {
              if (!o(t3)) return i(t3, a) || i(t3, "@@iterator") || ("Arguments" === n2(t3) ? u[a] : void 0);
            };
          }, 3110: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6518), o = r2(7751), i = r2(9565), a = r2(9504), u = r2(9039), c = r2(4376), s = r2(4901), l = r2(34), f = r2(2360), p = r2(5810), h = r2(757), y = r2(2195), d = r2(1240), g = r2(9617).includes, v = r2(9297), m = r2(655), b = r2(8235), w = r2(3392), S = r2(4495), O = r2(7819), M = String, x = TypeError, _ = o("JSON", "stringify"), E = o("BigInt"), j = a("".valueOf), k = a(true.valueOf), C = E && a(E.prototype.valueOf), A = a(/./.exec), P = a("".charAt), T = a("".charCodeAt), R = a("".replace), B = a("".slice), I = a([].push), D = a([].pop), L = a(1.1.toString), F = /[\uD800-\uDFFF]/g, N = /^[\uD800-\uDBFF]$/, z = /^[\uDC00-\uDFFF]$/, W = /^\d+$/, G = w(), H = w(), q = w(), $ = G.length, Y = H.length, U = !S || u(function() {
              var t3 = o("Symbol")("stringify detection");
              return "[null]" !== _([t3]) || "{}" !== _({ a: t3 }) || "{}" !== _(Object(t3));
            }), J = u(function() {
              return '"\\udf06\\ud834"' !== _("\uDF06\uD834") || '"\\udead"' !== _("\uDEAD");
            }), V = O ? o("JSON", "isRawJSON") : p, X = U ? function(t3, e3, r3) {
              return _(t3, function(t4, r4) {
                var n3 = i(e3, this, t4, r4);
                if (!h(n3)) return n3;
              }, r3);
            } : _, K = function(t3, e3, r3) {
              var n3 = P(r3, e3 - 1), o2 = P(r3, e3 + 1);
              return A(N, t3) && !A(z, o2) || A(z, t3) && !A(N, n3) ? "\\u" + L(T(t3, 0), 16) : t3;
            }, Q = function(t3, e3) {
              try {
                return t3(e3), true;
              } catch (t4) {
                return false;
              }
            }, Z = function(t3, e3) {
              return { toJSON: function() {
                var r3 = t3[e3];
                if (l(r3) || "bigint" == typeof r3) {
                  var n3 = r3.toJSON;
                  s(n3) && (r3 = i(n3, r3, e3));
                }
                return r3;
              } };
            };
            _ && n2({ target: "JSON", stat: true, arity: 3, forced: U || J || !O }, { stringify: function(t3, e3, r3) {
              var n3, o2 = s(e3) ? e3 : void 0, a2 = o2 ? void 0 : function(t4) {
                if (c(t4)) {
                  for (var e4 = t4.length, r4 = [], n4 = f(null), o3 = 0; o3 < e4; o3++) {
                    var i2, a3 = t4[o3];
                    if ("string" == typeof a3) i2 = a3;
                    else {
                      if ("number" != typeof a3 && "Number" !== y(a3) && "String" !== y(a3)) continue;
                      i2 = m(a3);
                    }
                    v(n4, i2) || (n4[i2] = true, I(r4, i2));
                  }
                  return r4;
                }
              }(e3), u2 = a2 && function(t4) {
                for (var e4 = 0, r4 = t4.length; e4 < r4; e4++) if (A(W, t4[e4])) return H;
                return "";
              }(a2), p2 = [], h2 = [], w2 = [], S2 = false, _2 = true, E2 = X(t3, function(t4, e4) {
                if (t4 = M(t4), a2) {
                  if (t4 === q) return D(h2), void (n3 = D(w2));
                  if (_2) _2 = false;
                  else if (this !== n3 && !c(this) && !g(a2, t4)) return;
                } else o2 && (e4 = i(o2, this, t4, e4));
                if (V(e4)) return O ? e4 : (S2 = true, G + (I(p2, e4.rawJSON) - 1));
                if (a2 && function(t5) {
                  if (!l(t5) || s(t5) || c(t5)) return false;
                  try {
                    return !function(t6) {
                      var e5 = y(t6);
                      return "Number" === e5 && Q(d, t6) || "String" === e5 && Q(j, t6) || "Boolean" === e5 && Q(k, t6) || !!C && "BigInt" === e5 && Q(C, t6);
                    }(t5);
                  } catch (t6) {
                    return true;
                  }
                }(e4)) {
                  if (g(h2, e4)) throw new x("Converting circular structure to JSON");
                  var r4 = function(t5, e5, r5) {
                    for (var n4 = f(null), o3 = 0, i2 = e5.length; o3 < i2; o3++) {
                      var a3 = e5[o3];
                      n4[r5 + a3] = Z(t5, a3);
                    }
                    return n4[q] = null, n4;
                  }(e4, a2, u2);
                  return I(h2, e4), I(w2, n3), n3 = r4, u2 && (S2 = true), r4;
                }
                return e4;
              }, r3);
              if ("string" != typeof E2) return E2;
              if (J && (E2 = R(E2, F, K)), !S2) return E2;
              for (var T2 = "", L2 = E2.length, N2 = 0; N2 < L2; N2++) {
                var z2 = P(E2, N2);
                if ('"' === z2) {
                  var U2 = b(E2, ++N2).end - 1, tt = B(E2, N2, U2);
                  B(tt, 0, $) === G ? T2 += p2[B(tt, $)] : B(tt, 0, Y) === H ? T2 += '"' + B(tt, Y) + '"' : T2 += '"' + tt + '"', N2 = U2;
                } else T2 += z2;
              }
              return T2;
            } });
          }, 3167: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(4901), o = r2(34), i = r2(2967);
            t2.exports = function(t3, e3, r3) {
              var a, u;
              return i && n2(a = e3.constructor) && a !== r3 && o(u = a.prototype) && u !== r3.prototype && i(t3, u), t3;
            };
          }, 3190: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(8299), o = r2(9472), i = o([n2("%String.prototype.indexOf%")]);
            t2.exports = function(t3, e3) {
              var r3 = n2(t3, !!e3);
              return "function" == typeof r3 && i(t3, ".prototype.") > -1 ? o([r3]) : r3;
            };
          }, 3196: function(t2, e2, r2) {
            "use strict";
            function n2(t3) {
              return n2 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, n2(t3);
            }
            var o = r2(8299)("%String%"), i = r2(1953);
            t2.exports = function(t3) {
              if ("symbol" === n2(t3)) throw new i("Cannot convert a Symbol value to a string");
              return o(t3);
            };
          }, 3392: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9504), o = 0, i = Math.random(), a = n2(1.1.toString);
            t2.exports = function(t3) {
              return "Symbol(" + (void 0 === t3 ? "" : t3) + ")_" + a(++o + i, 36);
            };
          }, 3418: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6518), o = r2(7916);
            n2({ target: "Array", stat: true, forced: !r2(4428)(function(t3) {
              Array.from(t3);
            }) }, { from: o });
          }, 3423: function(t2, e2, r2) {
            "use strict";
            function n2(t3) {
              return n2 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, n2(t3);
            }
            var o = r2(5049), i = r2(1226), a = r2(1953), u = r2(3581);
            t2.exports = function(t3, e3, r3) {
              if (!t3 || "object" !== n2(t3) && "function" != typeof t3) throw new a("`obj` must be an object or a function`");
              if ("string" != typeof e3 && "symbol" !== n2(e3)) throw new a("`property` must be a string or a symbol`");
              if (arguments.length > 3 && "boolean" != typeof arguments[3] && null !== arguments[3]) throw new a("`nonEnumerable`, if provided, must be a boolean or null");
              if (arguments.length > 4 && "boolean" != typeof arguments[4] && null !== arguments[4]) throw new a("`nonWritable`, if provided, must be a boolean or null");
              if (arguments.length > 5 && "boolean" != typeof arguments[5] && null !== arguments[5]) throw new a("`nonConfigurable`, if provided, must be a boolean or null");
              if (arguments.length > 6 && "boolean" != typeof arguments[6]) throw new a("`loose`, if provided, must be a boolean");
              var c = arguments.length > 3 ? arguments[3] : null, s = arguments.length > 4 ? arguments[4] : null, l = arguments.length > 5 ? arguments[5] : null, f = arguments.length > 6 && arguments[6], p = !!u && u(t3, e3);
              if (o) o(t3, e3, { configurable: null === l && p ? p.configurable : !l, enumerable: null === c && p ? p.enumerable : !c, value: r3, writable: null === s && p ? p.writable : !s });
              else {
                if (!f && (c || s || l)) throw new i("This environment does not support defining a property as non-configurable, non-writable, or non-enumerable.");
                t3[e3] = r3;
              }
            };
          }, 3451: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6518), o = r2(9504), i = r2(421), a = r2(34), u = r2(9297), c = r2(4913).f, s = r2(8480), l = r2(298), f = r2(4124), p = r2(3392), h = r2(2744), y = false, d = p("meta"), g = 0, v = function(t3) {
              c(t3, d, { value: { objectID: "O" + g++, weakData: {} } });
            }, m = t2.exports = { enable: function() {
              m.enable = function() {
              }, y = true;
              var t3 = s.f, e3 = o([].splice), r3 = {};
              r3[d] = 1, t3(r3).length && (s.f = function(r4) {
                for (var n3 = t3(r4), o2 = 0, i2 = n3.length; o2 < i2; o2++) if (n3[o2] === d) {
                  e3(n3, o2, 1);
                  break;
                }
                return n3;
              }, n2({ target: "Object", stat: true, forced: true }, { getOwnPropertyNames: l.f }));
            }, fastKey: function(t3, e3) {
              if (!a(t3)) return "symbol" == typeof t3 ? t3 : ("string" == typeof t3 ? "S" : "P") + t3;
              if (!u(t3, d)) {
                if (!f(t3)) return "F";
                if (!e3) return "E";
                v(t3);
              }
              return t3[d].objectID;
            }, getWeakData: function(t3, e3) {
              if (!u(t3, d)) {
                if (!f(t3)) return true;
                if (!e3) return false;
                v(t3);
              }
              return t3[d].weakData;
            }, onFreeze: function(t3) {
              return h && y && f(t3) && !u(t3, d) && v(t3), t3;
            } };
            i[d] = true;
          }, 3506: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(3925), o = String, i = TypeError;
            t2.exports = function(t3) {
              if (n2(t3)) return t3;
              throw new i("Can't set " + o(t3) + " as a prototype");
            };
          }, 3517: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9504), o = r2(9039), i = r2(4901), a = r2(6955), u = r2(7751), c = r2(3706), s = function() {
            }, l = u("Reflect", "construct"), f = /^\s*(?:class|function)\b/, p = n2(f.exec), h = !f.test(s), y = function(t3) {
              if (!i(t3)) return false;
              try {
                return l(s, [], t3), true;
              } catch (t4) {
                return false;
              }
            }, d = function(t3) {
              if (!i(t3)) return false;
              switch (a(t3)) {
                case "AsyncFunction":
                case "GeneratorFunction":
                case "AsyncGeneratorFunction":
                  return false;
              }
              try {
                return h || !!p(f, c(t3));
              } catch (t4) {
                return true;
              }
            };
            d.sham = true, t2.exports = !l || o(function() {
              var t3;
              return y(y.call) || !y(Object) || !y(function() {
                t3 = true;
              }) || t3;
            }) ? d : y;
          }, 3581: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(5759);
            if (n2) try {
              n2([], "length");
            } catch (t3) {
              n2 = null;
            }
            t2.exports = n2;
          }, 3624: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(1953), o = r2(9666), i = r2(8657), a = r2(2959), u = r2(2093);
            t2.exports = function(t3, e3) {
              if (!u(e3)) throw new n2("Assertion failed: P is not a Property Key");
              var r3 = a(t3, e3);
              if (null != r3) {
                if (!o(r3)) throw new n2(i(e3) + " is not a function: " + i(r3));
                return r3;
              }
            };
          }, 3692: function(t2) {
            "use strict";
            function e2(t3) {
              return e2 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, e2(t3);
            }
            t2.exports = function(t3) {
              return null === t3 || "function" != typeof t3 && "object" !== e2(t3);
            };
          }, 3706: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9504), o = r2(4901), i = r2(7629), a = n2(Function.toString);
            o(i.inspectSource) || (i.inspectSource = function(t3) {
              return a(t3);
            }), t2.exports = i.inspectSource;
          }, 3717: function(t2, e2) {
            "use strict";
            e2.f = Object.getOwnPropertySymbols;
          }, 3724: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9039);
            t2.exports = !n2(function() {
              return 7 !== Object.defineProperty({}, 1, { get: function() {
                return 7;
              } })[1];
            });
          }, 3771: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6518), o = r2(4373), i = r2(6469);
            n2({ target: "Array", proto: true }, { fill: o }), i("fill");
          }, 3772: function(t2, e2, r2) {
            "use strict";
            r2(5746);
          }, 3792: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(5397), o = r2(6469), i = r2(6269), a = r2(1181), u = r2(4913).f, c = r2(1088), s = r2(2529), l = r2(6395), f = r2(3724), p = "Array Iterator", h = a.set, y = a.getterFor(p);
            t2.exports = c(Array, "Array", function(t3, e3) {
              h(this, { type: p, target: n2(t3), index: 0, kind: e3 });
            }, function() {
              var t3 = y(this), e3 = t3.target, r3 = t3.index++;
              if (!e3 || r3 >= e3.length) return t3.target = null, s(void 0, true);
              switch (t3.kind) {
                case "keys":
                  return s(r3, false);
                case "values":
                  return s(e3[r3], false);
              }
              return s([r3, e3[r3]], false);
            }, "values");
            var d = i.Arguments = i.Array;
            if (o("keys"), o("values"), o("entries"), !l && f && "values" !== d.name) try {
              u(d, "name", { value: "values" });
            } catch (t3) {
            }
          }, 3925: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(34);
            t2.exports = function(t3) {
              return n2(t3) || null === t3;
            };
          }, 3994: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(7657).IteratorPrototype, o = r2(2360), i = r2(6980), a = r2(687), u = r2(6269), c = function() {
              return this;
            };
            t2.exports = function(t3, e3, r3, s) {
              var l = e3 + " Iterator";
              return t3.prototype = o(n2, { next: i(+!s, r3) }), a(t3, l, false, true), u[l] = c, t3;
            };
          }, 4006: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9504), o = r2(6279), i = r2(3451).getWeakData, a = r2(679), u = r2(8551), c = r2(4117), s = r2(34), l = r2(2652), f = r2(9213), p = r2(9297), h = r2(1181), y = h.set, d = h.getterFor, g = f.find, v = f.findIndex, m = n2([].splice), b = 0, w = function(t3) {
              return t3.frozen || (t3.frozen = new S());
            }, S = function() {
              this.entries = [];
            }, O = function(t3, e3) {
              return g(t3.entries, function(t4) {
                return t4[0] === e3;
              });
            };
            S.prototype = { get: function(t3) {
              var e3 = O(this, t3);
              if (e3) return e3[1];
            }, has: function(t3) {
              return !!O(this, t3);
            }, set: function(t3, e3) {
              var r3 = O(this, t3);
              r3 ? r3[1] = e3 : this.entries.push([t3, e3]);
            }, delete: function(t3) {
              var e3 = v(this.entries, function(e4) {
                return e4[0] === t3;
              });
              return ~e3 && m(this.entries, e3, 1), !!~e3;
            } }, t2.exports = { getConstructor: function(t3, e3, r3, n3) {
              var f2 = t3(function(t4, o2) {
                a(t4, h2), y(t4, { type: e3, id: b++, frozen: null }), c(o2) || l(o2, t4[n3], { that: t4, AS_ENTRIES: r3 });
              }), h2 = f2.prototype, g2 = d(e3), v2 = function(t4, e4, r4) {
                var n4 = g2(t4), o2 = i(u(e4), true);
                return true === o2 ? w(n4).set(e4, r4) : o2[n4.id] = r4, t4;
              };
              return o(h2, { delete: function(t4) {
                var e4 = g2(this);
                if (!s(t4)) return false;
                var r4 = i(t4);
                return true === r4 ? w(e4).delete(t4) : r4 && p(r4, e4.id) && delete r4[e4.id];
              }, has: function(t4) {
                var e4 = g2(this);
                if (!s(t4)) return false;
                var r4 = i(t4);
                return true === r4 ? w(e4).has(t4) : r4 && p(r4, e4.id);
              } }), o(h2, r3 ? { get: function(t4) {
                var e4 = g2(this);
                if (s(t4)) {
                  var r4 = i(t4);
                  if (true === r4) return w(e4).get(t4);
                  if (r4) return r4[e4.id];
                }
              }, set: function(t4, e4) {
                return v2(this, t4, e4);
              } } : { add: function(t4) {
                return v2(this, t4, true);
              } }), f2;
            } };
          }, 4055: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(4576), o = r2(34), i = n2.document, a = o(i) && o(i.createElement);
            t2.exports = function(t3) {
              return a ? i.createElement(t3) : {};
            };
          }, 4117: function(t2) {
            "use strict";
            t2.exports = function(t3) {
              return null == t3;
            };
          }, 4124: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9039), o = r2(34), i = r2(2195), a = r2(5652), u = Object.isExtensible, c = n2(function() {
              u(1);
            });
            t2.exports = c || a ? function(t3) {
              return !!o(t3) && (!a || "ArrayBuffer" !== i(t3)) && (!u || u(t3));
            } : u;
          }, 4209: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(8227), o = r2(6269), i = n2("iterator"), a = Array.prototype;
            t2.exports = function(t3) {
              return void 0 !== t3 && (o.Array === t3 || a[i] === t3);
            };
          }, 4213: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(3724), o = r2(9504), i = r2(9565), a = r2(9039), u = r2(1072), c = r2(3717), s = r2(8773), l = r2(8981), f = r2(7055), p = Object.assign, h = Object.defineProperty, y = o([].concat);
            t2.exports = !p || a(function() {
              if (n2 && 1 !== p({ b: 1 }, p(h({}, "a", { enumerable: true, get: function() {
                h(this, "b", { value: 3, enumerable: false });
              } }), { b: 2 })).b) return true;
              var t3 = {}, e3 = {}, r3 = Symbol("assign detection"), o2 = "abcdefghijklmnopqrst";
              return t3[r3] = 7, o2.split("").forEach(function(t4) {
                e3[t4] = t4;
              }), 7 !== p({}, t3)[r3] || u(p({}, e3)).join("") !== o2;
            }) ? function(t3, e3) {
              for (var r3 = l(t3), o2 = arguments.length, a2 = 1, p2 = c.f, h2 = s.f; o2 > a2; ) for (var d, g = f(arguments[a2++]), v = p2 ? y(u(g), p2(g)) : u(g), m = v.length, b = 0; m > b; ) d = v[b++], n2 && !i(h2, g, d) || (r3[d] = g[d]);
              return r3;
            } : p;
          }, 4218: function(t2) {
            "use strict";
            t2.exports = Math.floor;
          }, 4270: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9565), o = r2(4901), i = r2(34), a = TypeError;
            t2.exports = function(t3, e3) {
              var r3, u;
              if ("string" === e3 && o(r3 = t3.toString) && !i(u = n2(r3, t3))) return u;
              if (o(r3 = t3.valueOf) && !i(u = n2(r3, t3))) return u;
              if ("string" !== e3 && o(r3 = t3.toString) && !i(u = n2(r3, t3))) return u;
              throw new a("Can't convert object to primitive value");
            };
          }, 4373: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(8981), o = r2(5610), i = r2(6198);
            t2.exports = [].fill || function(t3) {
              for (var e3 = n2(this), r3 = i(e3), a = arguments.length, u = o(a > 1 ? arguments[1] : void 0, r3), c = a > 2 ? arguments[2] : void 0, s = void 0 === c ? r3 : o(c, r3); s > u; ) e3[u++] = t3;
              return e3;
            };
          }, 4376: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(2195);
            t2.exports = Array.isArray || function(t3) {
              return "Array" === n2(t3);
            };
          }, 4379: function(t2) {
            "use strict";
            function e2(t3) {
              return e2 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, e2(t3);
            }
            t2.exports = function() {
              if ("function" != typeof Symbol || "function" != typeof Object.getOwnPropertySymbols) return false;
              if ("symbol" === e2(Symbol.iterator)) return true;
              var t3 = {}, r2 = Symbol("test"), n2 = Object(r2);
              if ("string" == typeof r2) return false;
              if ("[object Symbol]" !== Object.prototype.toString.call(r2)) return false;
              if ("[object Symbol]" !== Object.prototype.toString.call(n2)) return false;
              for (var o in t3[r2] = 42, t3) return false;
              if ("function" == typeof Object.keys && 0 !== Object.keys(t3).length) return false;
              if ("function" == typeof Object.getOwnPropertyNames && 0 !== Object.getOwnPropertyNames(t3).length) return false;
              var i = Object.getOwnPropertySymbols(t3);
              if (1 !== i.length || i[0] !== r2) return false;
              if (!Object.prototype.propertyIsEnumerable.call(t3, r2)) return false;
              if ("function" == typeof Object.getOwnPropertyDescriptor) {
                var a = Object.getOwnPropertyDescriptor(t3, r2);
                if (42 !== a.value || true !== a.enumerable) return false;
              }
              return true;
            };
          }, 4428: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(8227)("iterator"), o = false;
            try {
              var i = 0, a = { next: function() {
                return { done: !!i++ };
              }, return: function() {
                o = true;
              } };
              a[n2] = function() {
                return this;
              }, Array.from(a, function() {
                throw 2;
              });
            } catch (t3) {
            }
            t2.exports = function(t3, e3) {
              try {
                if (!e3 && !o) return false;
              } catch (t4) {
                return false;
              }
              var r3 = false;
              try {
                var i2 = {};
                i2[n2] = function() {
                  return { next: function() {
                    return { done: r3 = true };
                  } };
                }, t3(i2);
              } catch (t4) {
              }
              return r3;
            };
          }, 4444: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6518), o = r2(7782), i = Math.cbrt, a = Math.abs, u = Math.pow;
            n2({ target: "Math", stat: true, forced: !i || 3 !== i(27) || 4 !== i(64) }, { cbrt: function(t3) {
              var e3 = +t3, r3 = o(e3) * u(a(e3), 1 / 3);
              return 0 !== e3 && isFinite(e3) ? (2 * r3 + e3 / (r3 * r3)) / 3 : r3;
            } });
          }, 4491: function(t2, e2, r2) {
            "use strict";
            var n2 = Array.prototype.slice, o = r2(9267), i = Object.keys, a = i ? function(t3) {
              return i(t3);
            } : r2(4717), u = Object.keys;
            a.shim = function() {
              if (Object.keys) {
                var t3 = function() {
                  var t4 = Object.keys(arguments);
                  return t4 && t4.length === arguments.length;
                }(1, 2);
                t3 || (Object.keys = function(t4) {
                  return o(t4) ? u(n2.call(t4)) : u(t4);
                });
              } else Object.keys = a;
              return Object.keys || a;
            }, t2.exports = a;
          }, 4495: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9519), o = r2(9039), i = r2(4576).String;
            t2.exports = !!Object.getOwnPropertySymbols && !o(function() {
              var t3 = Symbol("symbol detection");
              return !i(t3) || !(Object(t3) instanceof Symbol) || !Symbol.sham && n2 && n2 < 41;
            });
          }, 4527: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(3724), o = r2(4376), i = TypeError, a = Object.getOwnPropertyDescriptor, u = n2 && !function() {
              if (void 0 !== this) return true;
              try {
                Object.defineProperty([], "length", { writable: false }).length = 1;
              } catch (t3) {
                return t3 instanceof TypeError;
              }
            }();
            t2.exports = u ? function(t3, e3) {
              if (o(t3) && !a(t3, "length").writable) throw new i("Cannot set read only .length");
              return t3.length = e3;
            } : function(t3, e3) {
              return t3.length = e3;
            };
          }, 4576: function(t2, e2, r2) {
            "use strict";
            var n2 = function(t3) {
              return t3 && t3.Math === Math && t3;
            };
            t2.exports = n2("object" == typeof globalThis && globalThis) || n2("object" == typeof window && window) || n2("object" == typeof self && self) || n2("object" == typeof r2.g && r2.g) || n2("object" == typeof this && this) || /* @__PURE__ */ function() {
              return this;
            }() || Function("return this")();
          }, 4659: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(3724), o = r2(4913), i = r2(6980);
            t2.exports = function(t3, e3, r3) {
              n2 ? o.f(t3, e3, i(0, r3)) : t3[e3] = r3;
            };
          }, 4717: function(t2, e2, r2) {
            "use strict";
            function n2(t3) {
              return n2 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, n2(t3);
            }
            var o;
            if (!Object.keys) {
              var i = Object.prototype.hasOwnProperty, a = Object.prototype.toString, u = r2(9267), c = Object.prototype.propertyIsEnumerable, s = !c.call({ toString: null }, "toString"), l = c.call(function() {
              }, "prototype"), f = ["toString", "toLocaleString", "valueOf", "hasOwnProperty", "isPrototypeOf", "propertyIsEnumerable", "constructor"], p = function(t3) {
                var e3 = t3.constructor;
                return e3 && e3.prototype === t3;
              }, h = { $applicationCache: true, $console: true, $external: true, $frame: true, $frameElement: true, $frames: true, $innerHeight: true, $innerWidth: true, $onmozfullscreenchange: true, $onmozfullscreenerror: true, $outerHeight: true, $outerWidth: true, $pageXOffset: true, $pageYOffset: true, $parent: true, $scrollLeft: true, $scrollTop: true, $scrollX: true, $scrollY: true, $self: true, $webkitIndexedDB: true, $webkitStorageInfo: true, $window: true }, y = function() {
                if ("undefined" == typeof window) return false;
                for (var t3 in window) try {
                  if (!h["$" + t3] && i.call(window, t3) && null !== window[t3] && "object" === n2(window[t3])) try {
                    p(window[t3]);
                  } catch (t4) {
                    return true;
                  }
                } catch (t4) {
                  return true;
                }
                return false;
              }();
              o = function(t3) {
                var e3 = null !== t3 && "object" === n2(t3), r3 = "[object Function]" === a.call(t3), o2 = u(t3), c2 = e3 && "[object String]" === a.call(t3), h2 = [];
                if (!e3 && !r3 && !o2) throw new TypeError("Object.keys called on a non-object");
                var d = l && r3;
                if (c2 && t3.length > 0 && !i.call(t3, 0)) for (var g = 0; g < t3.length; ++g) h2.push(String(g));
                if (o2 && t3.length > 0) for (var v = 0; v < t3.length; ++v) h2.push(String(v));
                else for (var m in t3) d && "prototype" === m || !i.call(t3, m) || h2.push(String(m));
                if (s) for (var b = function(t4) {
                  if ("undefined" == typeof window || !y) return p(t4);
                  try {
                    return p(t4);
                  } catch (t5) {
                    return false;
                  }
                }(t3), w = 0; w < f.length; ++w) b && "constructor" === f[w] || !i.call(t3, f[w]) || h2.push(f[w]);
                return h2;
              };
            }
            t2.exports = o;
          }, 4722: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9142), o = r2(98);
            t2.exports = function(t3) {
              return o(t3), n2(t3);
            };
          }, 4901: function(t2) {
            "use strict";
            var e2 = "object" == typeof document && document.all;
            t2.exports = void 0 === e2 && void 0 !== e2 ? function(t3) {
              return "function" == typeof t3 || t3 === e2;
            } : function(t3) {
              return "function" == typeof t3;
            };
          }, 4913: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(3724), o = r2(5917), i = r2(8686), a = r2(8551), u = r2(6969), c = TypeError, s = Object.defineProperty, l = Object.getOwnPropertyDescriptor, f = "enumerable", p = "configurable", h = "writable";
            e2.f = n2 ? i ? function(t3, e3, r3) {
              if (a(t3), e3 = u(e3), a(r3), "function" == typeof t3 && "prototype" === e3 && "value" in r3 && h in r3 && !r3[h]) {
                var n3 = l(t3, e3);
                n3 && n3[h] && (t3[e3] = r3.value, r3 = { configurable: p in r3 ? r3[p] : n3[p], enumerable: f in r3 ? r3[f] : n3[f], writable: false });
              }
              return s(t3, e3, r3);
            } : s : function(t3, e3, r3) {
              if (a(t3), e3 = u(e3), a(r3), o) try {
                return s(t3, e3, r3);
              } catch (t4) {
              }
              if ("get" in r3 || "set" in r3) throw new c("Accessors not supported");
              return "value" in r3 && (t3[e3] = r3.value), t3;
            };
          }, 4940: function(t2) {
            "use strict";
            t2.exports = Math.abs;
          }, 5031: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(7751), o = r2(9504), i = r2(8480), a = r2(3717), u = r2(8551), c = o([].concat);
            t2.exports = n2("Reflect", "ownKeys") || function(t3) {
              var e3 = i.f(u(t3)), r3 = a.f;
              return r3 ? c(e3, r3(t3)) : e3;
            };
          }, 5049: function(t2) {
            "use strict";
            var e2 = Object.defineProperty || false;
            if (e2) try {
              e2({}, "a", { value: 1 });
            } catch (t3) {
              e2 = false;
            }
            t2.exports = e2;
          }, 5081: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6518), o = r2(4576);
            n2({ global: true, forced: o.globalThis !== o }, { globalThis: o });
          }, 5118: function(t2) {
            "use strict";
            t2.exports = Function.prototype.call;
          }, 5213: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(4576), o = r2(9039), i = n2.RegExp, a = !o(function() {
              var t3 = true;
              try {
                i(".", "d");
              } catch (e4) {
                t3 = false;
              }
              var e3 = {}, r3 = "", n3 = t3 ? "dgimsy" : "gimsy", o2 = function(t4, n4) {
                Object.defineProperty(e3, t4, { get: function() {
                  return r3 += n4, true;
                } });
              }, a2 = { dotAll: "s", global: "g", ignoreCase: "i", multiline: "m", sticky: "y" };
              for (var u in t3 && (a2.hasIndices = "d"), a2) o2(u, a2[u]);
              return Object.getOwnPropertyDescriptor(i.prototype, "flags").get.call(e3) !== n3 || r3 !== n3;
            });
            t2.exports = { correct: a };
          }, 5224: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(7851);
            t2.exports = function(t3) {
              return arguments.length > 1 ? n2(t3, arguments[1]) : n2(t3);
            };
          }, 5247: function(t2) {
            "use strict";
            function e2(t3) {
              return e2 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, e2(t3);
            }
            t2.exports = function(t3) {
              return !!t3 && ("function" == typeof t3 || "object" === e2(t3));
            };
          }, 5397: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(7055), o = r2(7750);
            t2.exports = function(t3) {
              return n2(o(t3));
            };
          }, 5465: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(2703);
            t2.exports = Function.prototype.bind || n2;
          }, 5506: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6518), o = r2(2357).entries;
            n2({ target: "Object", stat: true }, { entries: function(t3) {
              return o(t3);
            } });
          }, 5509: function(t2, e2, r2) {
            "use strict";
            function n2(t3) {
              return n2 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, n2(t3);
            }
            var o = r2(8299)("%String%"), i = r2(5224), a = r2(3196);
            t2.exports = function(t3) {
              var e3 = i(t3, o);
              return "symbol" === n2(e3) ? e3 : a(e3);
            };
          }, 5586: function(t2, e2, r2) {
            "use strict";
            function n2(t3) {
              return n2 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, n2(t3);
            }
            var o = r2(1622), i = r2(9302), a = r2(8950);
            t2.exports = o ? function(t3) {
              return o(t3);
            } : i ? function(t3) {
              if (!t3 || "object" !== n2(t3) && "function" != typeof t3) throw new TypeError("getProto: not an object");
              return i(t3);
            } : a ? function(t3) {
              return a(t3);
            } : null;
          }, 5610: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(1291), o = Math.max, i = Math.min;
            t2.exports = function(t3, e3) {
              var r3 = n2(t3);
              return r3 < 0 ? o(r3 + e3, 0) : i(r3, e3);
            };
          }, 5652: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9039);
            t2.exports = n2(function() {
              if ("function" == typeof ArrayBuffer) {
                var t3 = new ArrayBuffer(8);
                Object.isExtensible(t3) && Object.defineProperty(t3, "a", { value: 8 });
              }
            });
          }, 5745: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(7629), o = Object.create || Object;
            t2.exports = function(t3, e3) {
              return n2[t3] || (n2[t3] = e3 || o(null));
            };
          }, 5746: function(t2, e2, r2) {
            "use strict";
            var n2, o = r2(2744), i = r2(4576), a = r2(9504), u = r2(6279), c = r2(3451), s = r2(6468), l = r2(4006), f = r2(34), p = r2(1181).enforce, h = r2(9039), y = r2(8622), d = Object, g = Array.isArray, v = d.isExtensible, m = d.isFrozen, b = d.isSealed, w = d.freeze, S = d.seal, O = !i.ActiveXObject && "ActiveXObject" in i, M = function(t3) {
              return function() {
                return t3(this, arguments.length ? arguments[0] : void 0);
              };
            }, x = s("WeakMap", M, l), _ = x.prototype, E = a(_.set);
            if (y) if (O) {
              n2 = l.getConstructor(M, "WeakMap", true), c.enable();
              var j = a(_.delete), k = a(_.has), C = a(_.get);
              u(_, { delete: function(t3) {
                if (f(t3) && !v(t3)) {
                  var e3 = p(this);
                  return e3.frozen || (e3.frozen = new n2()), j(this, t3) || e3.frozen.delete(t3);
                }
                return j(this, t3);
              }, has: function(t3) {
                if (f(t3) && !v(t3)) {
                  var e3 = p(this);
                  return e3.frozen || (e3.frozen = new n2()), k(this, t3) || e3.frozen.has(t3);
                }
                return k(this, t3);
              }, get: function(t3) {
                if (f(t3) && !v(t3)) {
                  var e3 = p(this);
                  return e3.frozen || (e3.frozen = new n2()), k(this, t3) ? C(this, t3) : e3.frozen.get(t3);
                }
                return C(this, t3);
              }, set: function(t3, e3) {
                if (f(t3) && !v(t3)) {
                  var r3 = p(this);
                  r3.frozen || (r3.frozen = new n2()), k(this, t3) ? E(this, t3, e3) : r3.frozen.set(t3, e3);
                } else E(this, t3, e3);
                return this;
              } });
            } else o && h(function() {
              var t3 = w([]);
              return E(new x(), t3, 1), !m(t3);
            }) && u(_, { set: function(t3, e3) {
              var r3;
              return g(t3) && (m(t3) ? r3 = w : b(t3) && (r3 = S)), E(this, t3, e3), r3 && r3(t3), this;
            } });
          }, 5755: function(t2, e2, r2) {
            "use strict";
            r2(6961)();
          }, 5759: function(t2) {
            "use strict";
            t2.exports = Object.getOwnPropertyDescriptor;
          }, 5810: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(34), o = r2(1181).get;
            t2.exports = function(t3) {
              if (!n2(t3)) return false;
              var e3 = o(t3);
              return !!e3 && "RawJSON" === e3.type;
            };
          }, 5914: function(t2, e2, r2) {
            "use strict";
            r2(6518)({ target: "Math", stat: true }, { sign: r2(7782) });
          }, 5917: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(3724), o = r2(9039), i = r2(4055);
            t2.exports = !n2 && !o(function() {
              return 7 !== Object.defineProperty(i("div"), "a", { get: function() {
                return 7;
              } }).a;
            });
          }, 5966: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9306), o = r2(4117);
            t2.exports = function(t3, e3) {
              var r3 = t3[e3];
              return o(r3) ? void 0 : n2(r3);
            };
          }, 6034: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6518), o = r2(2357).values;
            n2({ target: "Object", stat: true }, { values: function(t3) {
              return o(t3);
            } });
          }, 6076: function(t2) {
            "use strict";
            t2.exports = ReferenceError;
          }, 6080: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(7476), o = r2(9306), i = r2(616), a = n2(n2.bind);
            t2.exports = function(t3, e3) {
              return o(t3), void 0 === e3 ? t3 : i ? a(t3, e3) : function() {
                return t3.apply(e3, arguments);
              };
            };
          }, 6114: function(t2) {
            "use strict";
            t2.exports = Math.pow;
          }, 6119: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(5745), o = r2(3392), i = n2("keys");
            t2.exports = function(t3) {
              return i[t3] || (i[t3] = o(t3));
            };
          }, 6198: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(8014);
            t2.exports = function(t3) {
              return n2(t3.length);
            };
          }, 6269: function(t2) {
            "use strict";
            t2.exports = Object.create ? /* @__PURE__ */ Object.create(null) : {};
          }, 6279: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6840);
            t2.exports = function(t3, e3, r3) {
              for (var o in e3) n2(t3, o, e3[o], r3);
              return t3;
            };
          }, 6319: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(8551), o = r2(9539);
            t2.exports = function(t3, e3, r3, i) {
              try {
                return i ? e3(n2(r3)[0], r3[1]) : e3(r3);
              } catch (e4) {
                o(t3, "throw", e4);
              }
            };
          }, 6395: function(t2) {
            "use strict";
            t2.exports = false;
          }, 6468: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6518), o = r2(4576), i = r2(9504), a = r2(2796), u = r2(6840), c = r2(3451), s = r2(2652), l = r2(679), f = r2(4901), p = r2(4117), h = r2(34), y = r2(9039), d = r2(4428), g = r2(687), v = r2(3167);
            t2.exports = function(t3, e3, r3) {
              var m = -1 !== t3.indexOf("Map"), b = -1 !== t3.indexOf("Weak"), w = m ? "set" : "add", S = o[t3], O = S && S.prototype, M = S, x = {}, _ = function(t4) {
                var e4 = i(O[t4]);
                u(O, t4, "add" === t4 ? function(t5) {
                  return e4(this, 0 === t5 ? 0 : t5), this;
                } : "delete" === t4 ? function(t5) {
                  return !(b && !h(t5)) && e4(this, 0 === t5 ? 0 : t5);
                } : "get" === t4 ? function(t5) {
                  return b && !h(t5) ? void 0 : e4(this, 0 === t5 ? 0 : t5);
                } : "has" === t4 ? function(t5) {
                  return !(b && !h(t5)) && e4(this, 0 === t5 ? 0 : t5);
                } : function(t5, r4) {
                  return e4(this, 0 === t5 ? 0 : t5, r4), this;
                });
              };
              if (a(t3, !f(S) || !(b || O.forEach && !y(function() {
                new S().entries().next();
              })))) M = r3.getConstructor(e3, t3, m, w), c.enable();
              else if (a(t3, true)) {
                var E = new M(), j = E[w](b ? {} : -0, 1) !== E, k = y(function() {
                  E.has(1);
                }), C = d(function(t4) {
                  new S(t4);
                }), A = !b && y(function() {
                  for (var t4 = new S(), e4 = 5; e4--; ) t4[w](e4, e4);
                  return !t4.has(-0);
                });
                C || ((M = e3(function(t4, e4) {
                  l(t4, O);
                  var r4 = v(new S(), t4, M);
                  return p(e4) || s(e4, r4[w], { that: r4, AS_ENTRIES: m }), r4;
                })).prototype = O, O.constructor = M), (k || A) && (_("delete"), _("has"), m && _("get")), (A || j) && _(w), b && O.clear && delete O.clear;
              }
              return x[t3] = M, n2({ global: true, constructor: true, forced: M !== S }, x), g(M, t3), b || r3.setStrong(M, t3, m), M;
            };
          }, 6469: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(8227), o = r2(2360), i = r2(4913).f, a = n2("unscopables"), u = Array.prototype;
            void 0 === u[a] && i(u, a, { configurable: true, value: o(null) }), t2.exports = function(t3) {
              u[a][t3] = true;
            };
          }, 6518: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(4576), o = r2(7347).f, i = r2(6699), a = r2(6840), u = r2(9433), c = r2(7740), s = r2(2796);
            t2.exports = function(t3, e3) {
              var r3, l, f, p, h, y = t3.target, d = t3.global, g = t3.stat;
              if (r3 = d ? n2 : g ? n2[y] || u(y, {}) : n2[y] && n2[y].prototype) for (l in e3) {
                if (p = e3[l], f = t3.dontCallGetSet ? (h = o(r3, l)) && h.value : r3[l], !s(d ? l : y + (g ? "." : "#") + l, t3.forced) && void 0 !== f) {
                  if (typeof p == typeof f) continue;
                  c(p, f);
                }
                (t3.sham || f && f.sham) && i(p, "sham", true), a(r3, l, p, t3);
              }
            };
          }, 6634: function(t2, e2, r2) {
            "use strict";
            function n2(t3) {
              return n2 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, n2(t3);
            }
            var o = r2(3190), i = o("Object.prototype.toString"), a = r2(377)(), u = r2(8475);
            if (a) {
              var c = o("Symbol.prototype.toString"), s = u(/^Symbol\(.*\)$/);
              t2.exports = function(t3) {
                if ("symbol" === n2(t3)) return true;
                if (!t3 || "object" !== n2(t3) || "[object Symbol]" !== i(t3)) return false;
                try {
                  return function(t4) {
                    return "symbol" === n2(t4.valueOf()) && s(c(t4));
                  }(t3);
                } catch (t4) {
                  return false;
                }
              };
            } else t2.exports = function(t3) {
              return false;
            };
          }, 6681: function(t2) {
            "use strict";
            t2.exports = Number.isNaN || function(t3) {
              return t3 != t3;
            };
          }, 6698: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(5049), o = function() {
              return !!n2;
            };
            o.hasArrayLengthDefineBug = function() {
              if (!n2) return null;
              try {
                return 1 !== n2([], "length", { value: 1 }).length;
              } catch (t3) {
                return true;
              }
            }, t2.exports = o;
          }, 6699: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(3724), o = r2(4913), i = r2(6980);
            t2.exports = n2 ? function(t3, e3, r3) {
              return o.f(t3, e3, i(1, r3));
            } : function(t3, e3, r3) {
              return t3[e3] = r3, t3;
            };
          }, 6706: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9504), o = r2(9306);
            t2.exports = function(t3, e3, r3) {
              try {
                return n2(o(Object.getOwnPropertyDescriptor(t3, e3)[r3]));
              } catch (t4) {
              }
            };
          }, 6761: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6518), o = r2(4576), i = r2(9565), a = r2(9504), u = r2(6395), c = r2(3724), s = r2(4495), l = r2(9039), f = r2(9297), p = r2(1625), h = r2(8551), y = r2(5397), d = r2(6969), g = r2(655), v = r2(6980), m = r2(2360), b = r2(1072), w = r2(8480), S = r2(298), O = r2(3717), M = r2(7347), x = r2(4913), _ = r2(6801), E = r2(8773), j = r2(6840), k = r2(2106), C = r2(5745), A = r2(6119), P = r2(421), T = r2(3392), R = r2(8227), B = r2(1951), I = r2(2892), D = r2(8242), L = r2(687), F = r2(1181), N = r2(9213).forEach, z = A("hidden"), W = "Symbol", G = "prototype", H = F.set, q = F.getterFor(W), $ = Object[G], Y = o.Symbol, U = Y && Y[G], J = o.RangeError, V = o.TypeError, X = o.QObject, K = M.f, Q = x.f, Z = S.f, tt = E.f, et = a([].push), rt = C("symbols"), nt = C("op-symbols"), ot = C("wks"), it = !X || !X[G] || !X[G].findChild, at = function(t3, e3, r3) {
              var n3 = K($, e3);
              return n3 && delete $[e3], Q(t3, e3, r3), n3 && t3 !== $ && Q($, e3, n3), t3;
            }, ut = c && l(function() {
              return 7 !== m(Q({}, "a", { get: function() {
                return Q(this, "a", { value: 7 }).a;
              } })).a;
            }) ? at : Q, ct = function(t3, e3) {
              var r3 = rt[t3] = m(U);
              return H(r3, { type: W, tag: t3, description: e3 }), c || (r3.description = e3), r3;
            }, st = function(t3, e3, r3) {
              t3 === $ && st(nt, e3, r3), h(t3);
              var n3 = d(e3);
              return h(r3), f(rt, n3) ? (("enumerable" in r3 ? !r3.enumerable : !f(t3, n3) || f(t3, z) && t3[z][n3]) ? (f(t3, z) || Q(t3, z, v(1, m(null))), t3[z][n3] = true) : (f(t3, z) && t3[z][n3] && (t3[z][n3] = false), r3 = m(r3, { enumerable: v(0, false) })), ut(t3, n3, r3)) : Q(t3, n3, r3);
            }, lt = function(t3, e3) {
              h(t3);
              var r3 = y(e3), n3 = b(r3).concat(yt(r3));
              return N(n3, function(e4) {
                c && !i(ft, r3, e4) || st(t3, e4, r3[e4]);
              }), t3;
            }, ft = function(t3) {
              var e3 = d(t3), r3 = i(tt, this, e3);
              return !(this === $ && f(rt, e3) && !f(nt, e3)) && (!(r3 || !f(this, e3) || !f(rt, e3) || f(this, z) && this[z][e3]) || r3);
            }, pt = function(t3, e3) {
              var r3 = y(t3), n3 = d(e3);
              if (r3 !== $ || !f(rt, n3) || f(nt, n3)) {
                var o2 = K(r3, n3);
                return !o2 || !f(rt, n3) || f(r3, z) && r3[z][n3] || (o2.enumerable = true), o2;
              }
            }, ht = function(t3) {
              var e3 = Z(y(t3)), r3 = [];
              return N(e3, function(t4) {
                f(rt, t4) || f(P, t4) || et(r3, t4);
              }), r3;
            }, yt = function(t3) {
              var e3 = t3 === $, r3 = Z(e3 ? nt : y(t3)), n3 = [];
              return N(r3, function(t4) {
                !f(rt, t4) || e3 && !f($, t4) || et(n3, rt[t4]);
              }), n3;
            };
            s || (Y = function() {
              if (p(U, this)) throw new V("Symbol is not a constructor");
              var t3 = arguments.length && void 0 !== arguments[0] ? g(arguments[0]) : void 0, e3 = T(t3), r3 = function(t4) {
                var n3 = void 0 === this ? o : this;
                n3 === $ && i(r3, nt, t4), f(n3, z) && f(n3[z], e3) && (n3[z][e3] = false);
                var a2 = v(1, t4);
                try {
                  ut(n3, e3, a2);
                } catch (t5) {
                  if (!(t5 instanceof J)) throw t5;
                  at(n3, e3, a2);
                }
              };
              return c && it && ut($, e3, { configurable: true, set: r3 }), ct(e3, t3);
            }, j(U = Y[G], "toString", function() {
              return q(this).tag;
            }), j(Y, "withoutSetter", function(t3) {
              return ct(T(t3), t3);
            }), E.f = ft, x.f = st, _.f = lt, M.f = pt, w.f = S.f = ht, O.f = yt, B.f = function(t3) {
              return ct(R(t3), t3);
            }, c && (k(U, "description", { configurable: true, get: function() {
              return q(this).description;
            } }), u || j($, "propertyIsEnumerable", ft, { unsafe: true }))), n2({ global: true, constructor: true, wrap: true, forced: !s, sham: !s }, { Symbol: Y }), N(b(ot), function(t3) {
              I(t3);
            }), n2({ target: W, stat: true, forced: !s }, { useSetter: function() {
              it = true;
            }, useSimple: function() {
              it = false;
            } }), n2({ target: "Object", stat: true, forced: !s, sham: !c }, { create: function(t3, e3) {
              return void 0 === e3 ? m(t3) : lt(m(t3), e3);
            }, defineProperty: st, defineProperties: lt, getOwnPropertyDescriptor: pt }), n2({ target: "Object", stat: true, forced: !s }, { getOwnPropertyNames: ht }), D(), L(Y, W), P[z] = true;
          }, 6801: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(3724), o = r2(8686), i = r2(4913), a = r2(8551), u = r2(5397), c = r2(1072);
            e2.f = n2 && !o ? Object.defineProperties : function(t3, e3) {
              a(t3);
              for (var r3, n3 = u(e3), o2 = c(e3), s = o2.length, l = 0; s > l; ) i.f(t3, r3 = o2[l++], n3[r3]);
              return t3;
            };
          }, 6823: function(t2) {
            "use strict";
            var e2 = String;
            t2.exports = function(t3) {
              try {
                return e2(t3);
              } catch (t4) {
                return "Object";
              }
            };
          }, 6837: function(t2) {
            "use strict";
            var e2 = TypeError;
            t2.exports = function(t3) {
              if (t3 > 9007199254740991) throw new e2("Maximum allowed index exceeded");
              return t3;
            };
          }, 6840: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(4901), o = r2(4913), i = r2(283), a = r2(9433);
            t2.exports = function(t3, e3, r3, u) {
              u || (u = {});
              var c = u.enumerable, s = void 0 !== u.name ? u.name : e3;
              if (n2(r3) && i(r3, s, u), u.global) c ? t3[e3] = r3 : a(e3, r3);
              else {
                try {
                  u.unsafe ? t3[e3] && (c = true) : delete t3[e3];
                } catch (t4) {
                }
                c ? t3[e3] = r3 : o.f(t3, e3, { value: r3, enumerable: false, configurable: !u.nonConfigurable, writable: !u.nonWritable });
              }
              return t3;
            };
          }, 6938: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(2360), o = r2(2106), i = r2(6279), a = r2(6080), u = r2(679), c = r2(4117), s = r2(2652), l = r2(1088), f = r2(2529), p = r2(7633), h = r2(3724), y = r2(3451).fastKey, d = r2(1181), g = d.set, v = d.getterFor;
            t2.exports = { getConstructor: function(t3, e3, r3, l2) {
              var f2 = t3(function(t4, o2) {
                u(t4, p2), g(t4, { type: e3, index: n2(null), first: null, last: null, size: 0 }), h || (t4.size = 0), c(o2) || s(o2, t4[l2], { that: t4, AS_ENTRIES: r3 });
              }), p2 = f2.prototype, d2 = v(e3), m = function(t4, e4, r4) {
                var n3, o2, i2 = d2(t4), a2 = b(t4, e4);
                return a2 ? a2.value = r4 : (i2.last = a2 = { index: o2 = y(e4, true), key: e4, value: r4, previous: n3 = i2.last, next: null, removed: false }, i2.first || (i2.first = a2), n3 && (n3.next = a2), h ? i2.size++ : t4.size++, "F" !== o2 && (i2.index[o2] = a2)), t4;
              }, b = function(t4, e4) {
                var r4, n3 = d2(t4), o2 = y(e4);
                if ("F" !== o2) return n3.index[o2];
                for (r4 = n3.first; r4; r4 = r4.next) if (r4.key === e4) return r4;
              };
              return i(p2, { clear: function() {
                for (var t4 = d2(this), e4 = t4.first; e4; ) e4.removed = true, e4.previous && (e4.previous = e4.previous.next = null), e4 = e4.next;
                t4.first = t4.last = null, t4.index = n2(null), h ? t4.size = 0 : this.size = 0;
              }, delete: function(t4) {
                var e4 = this, r4 = d2(e4), n3 = b(e4, t4);
                if (n3) {
                  var o2 = n3.next, i2 = n3.previous;
                  delete r4.index[n3.index], n3.removed = true, i2 && (i2.next = o2), o2 && (o2.previous = i2), r4.first === n3 && (r4.first = o2), r4.last === n3 && (r4.last = i2), h ? r4.size-- : e4.size--;
                }
                return !!n3;
              }, forEach: function(t4) {
                for (var e4, r4 = d2(this), n3 = a(t4, arguments.length > 1 ? arguments[1] : void 0); e4 = e4 ? e4.next : r4.first; ) for (n3(e4.value, e4.key, this); e4 && e4.removed; ) e4 = e4.previous;
              }, has: function(t4) {
                return !!b(this, t4);
              } }), i(p2, r3 ? { get: function(t4) {
                var e4 = b(this, t4);
                return e4 && e4.value;
              }, set: function(t4, e4) {
                return m(this, 0 === t4 ? 0 : t4, e4);
              } } : { add: function(t4) {
                return m(this, t4 = 0 === t4 ? 0 : t4, t4);
              } }), h && o(p2, "size", { configurable: true, get: function() {
                return d2(this).size;
              } }), f2;
            }, setStrong: function(t3, e3, r3) {
              var n3 = e3 + " Iterator", o2 = v(e3), i2 = v(n3);
              l(t3, e3, function(t4, e4) {
                g(this, { type: n3, target: t4, state: o2(t4), kind: e4, last: null });
              }, function() {
                for (var t4 = i2(this), e4 = t4.kind, r4 = t4.last; r4 && r4.removed; ) r4 = r4.previous;
                return t4.target && (t4.last = r4 = r4 ? r4.next : t4.state.first) ? f("keys" === e4 ? r4.key : "values" === e4 ? r4.value : [r4.key, r4.value], false) : (t4.target = null, f(void 0, true));
              }, r3 ? "entries" : "values", !r3, true), p(e3);
            } };
          }, 6955: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(2140), o = r2(4901), i = r2(2195), a = r2(8227)("toStringTag"), u = Object, c = "Arguments" === i(/* @__PURE__ */ function() {
              return arguments;
            }());
            t2.exports = n2 ? i : function(t3) {
              var e3, r3, n3;
              return void 0 === t3 ? "Undefined" : null === t3 ? "Null" : "string" == typeof (r3 = function(t4, e4) {
                try {
                  return t4[e4];
                } catch (t5) {
                }
              }(e3 = u(t3), a)) ? r3 : c ? i(e3) : "Object" === (n3 = i(e3)) && o(e3.callee) ? "Arguments" : n3;
            };
          }, 6961: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(2623), o = r2(986);
            t2.exports = function() {
              var t3 = n2();
              return o(Object, { hasOwn: t3 }, { hasOwn: function() {
                return Object.hasOwn !== t3;
              } }), t3;
            };
          }, 6969: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(2777), o = r2(757);
            t2.exports = function(t3) {
              var e3 = n2(t3, "string");
              return o(e3) ? e3 : e3 + "";
            };
          }, 6980: function(t2) {
            "use strict";
            t2.exports = function(t3, e2) {
              return { enumerable: !(1 & t3), configurable: !(2 & t3), writable: !(4 & t3), value: e2 };
            };
          }, 7040: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(4495);
            t2.exports = n2 && !Symbol.sham && "symbol" == typeof Symbol.iterator;
          }, 7047: function(t2) {
            "use strict";
            t2.exports = URIError;
          }, 7052: function(t2) {
            "use strict";
            t2.exports = Function.prototype.apply;
          }, 7055: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9504), o = r2(9039), i = r2(2195), a = Object, u = n2("".split);
            t2.exports = o(function() {
              return !a("z").propertyIsEnumerable(0);
            }) ? function(t3) {
              return "String" === i(t3) ? u(t3, "") : a(t3);
            } : a;
          }, 7347: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(3724), o = r2(9565), i = r2(8773), a = r2(6980), u = r2(5397), c = r2(6969), s = r2(9297), l = r2(5917), f = Object.getOwnPropertyDescriptor;
            e2.f = n2 ? f : function(t3, e3) {
              if (t3 = u(t3), e3 = c(e3), l) try {
                return f(t3, e3);
              } catch (t4) {
              }
              if (s(t3, e3)) return a(!o(i.f, t3, e3), t3[e3]);
            };
          }, 7433: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(4376), o = r2(3517), i = r2(34), a = r2(8227)("species"), u = Array;
            t2.exports = function(t3) {
              var e3;
              return n2(t3) && (e3 = t3.constructor, (o(e3) && (e3 === u || n2(e3.prototype)) || i(e3) && null === (e3 = e3[a])) && (e3 = void 0)), void 0 === e3 ? u : e3;
            };
          }, 7476: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(2195), o = r2(9504);
            t2.exports = function(t3) {
              if ("Function" === n2(t3)) return o(t3);
            };
          }, 7548: function(t2) {
            "use strict";
            t2.exports = Math.round;
          }, 7629: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6395), o = r2(4576), i = r2(9433), a = "__core-js_shared__", u = t2.exports = o[a] || i(a, {});
            (u.versions || (u.versions = [])).push({ version: "3.51.0", mode: n2 ? "pure" : "global", copyright: "\xA9 2013\u20132025 Denis Pushkarev (zloirock.ru), 2025\u20132026 CoreJS Company (core-js.io). All rights reserved.", license: "https://github.com/zloirock/core-js/blob/v3.51.0/LICENSE", source: "https://github.com/zloirock/core-js" });
          }, 7633: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(7751), o = r2(2106), i = r2(8227), a = r2(3724), u = i("species");
            t2.exports = function(t3) {
              var e3 = n2(t3);
              a && e3 && !e3[u] && o(e3, u, { configurable: true, get: function() {
                return this;
              } });
            };
          }, 7657: function(t2, e2, r2) {
            "use strict";
            var n2, o, i, a = r2(9039), u = r2(4901), c = r2(34), s = r2(2360), l = r2(2787), f = r2(6840), p = r2(8227), h = r2(6395), y = p("iterator"), d = false;
            [].keys && ("next" in (i = [].keys()) ? (o = l(l(i))) !== Object.prototype && (n2 = o) : d = true), !c(n2) || a(function() {
              var t3 = {};
              return n2[y].call(t3) !== t3;
            }) ? n2 = {} : h && (n2 = s(n2)), u(n2[y]) || f(n2, y, function() {
              return this;
            }), t2.exports = { IteratorPrototype: n2, BUGGY_SAFARI_ITERATORS: d };
          }, 7680: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9504);
            t2.exports = n2([].slice);
          }, 7740: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9297), o = r2(5031), i = r2(7347), a = r2(4913);
            t2.exports = function(t3, e3, r3) {
              for (var u = o(e3), c = a.f, s = i.f, l = 0; l < u.length; l++) {
                var f = u[l];
                n2(t3, f) || r3 && n2(r3, f) || c(t3, f, s(e3, f));
              }
            };
          }, 7750: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(4117), o = TypeError;
            t2.exports = function(t3) {
              if (n2(t3)) throw new o("Can't call method on " + t3);
              return t3;
            };
          }, 7751: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(4576), o = r2(4901);
            t2.exports = function(t3, e3) {
              return arguments.length < 2 ? (r3 = n2[t3], o(r3) ? r3 : void 0) : n2[t3] && n2[t3][e3];
              var r3;
            };
          }, 7764: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(8183).charAt, o = r2(655), i = r2(1181), a = r2(1088), u = r2(2529), c = "String Iterator", s = i.set, l = i.getterFor(c);
            a(String, "String", function(t3) {
              s(this, { type: c, string: o(t3), index: 0 });
            }, function() {
              var t3, e3 = l(this), r3 = e3.string, o2 = e3.index;
              return o2 >= r3.length ? u(void 0, true) : (t3 = n2(r3, o2), e3.index += t3.length, u(t3, false));
            });
          }, 7782: function(t2) {
            "use strict";
            t2.exports = Math.sign || function(t3) {
              var e2 = +t3;
              return 0 === e2 || e2 != e2 ? e2 : e2 < 0 ? -1 : 1;
            };
          }, 7787: function(t2) {
            "use strict";
            var e2 = Math.log, r2 = Math.LN2;
            t2.exports = Math.log2 || function(t3) {
              return e2(t3) / r2;
            };
          }, 7812: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6518), o = r2(9297), i = r2(757), a = r2(6823), u = r2(5745), c = r2(1296), s = u("symbol-to-string-registry");
            n2({ target: "Symbol", stat: true, forced: !c }, { keyFor: function(t3) {
              if (!i(t3)) throw new TypeError(a(t3) + " is not a symbol");
              if (o(s, t3)) return s[t3];
            } });
          }, 7819: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9039);
            t2.exports = !n2(function() {
              var t3 = "9007199254740993", e3 = JSON.rawJSON(t3);
              return !JSON.isRawJSON(e3) || JSON.stringify(e3) !== t3;
            });
          }, 7851: function(t2, e2, r2) {
            "use strict";
            function n2(t3) {
              return n2 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, n2(t3);
            }
            var o = "function" == typeof Symbol && "symbol" === n2(Symbol.iterator), i = r2(9666), a = r2(2446), u = r2(6634), c = r2(1953), s = r2(3692), l = r2(3624);
            t2.exports = function(t3) {
              if (s(t3)) return t3;
              var e3, r3 = "default";
              if (arguments.length > 1 && (arguments[1] === String ? r3 = "string" : arguments[1] === Number && (r3 = "number")), o && (Symbol.toPrimitive ? e3 = l(t3, Symbol.toPrimitive) : u(t3) && (e3 = Symbol.prototype.valueOf)), void 0 !== e3) {
                var n3 = e3.call(t3, r3);
                if (s(n3)) return n3;
                throw new c("unable to convert exotic object to primitive");
              }
              return "default" === r3 && (a(t3) || u(t3)) && (r3 = "string"), function(t4, e4) {
                if (null == t4) throw new c("Cannot call method on " + t4);
                if ("string" != typeof e4 || "number" !== e4 && "string" !== e4) throw new c('hint must be "string" or "number"');
                var r4, n4, o2, a2 = "string" === e4 ? ["toString", "valueOf"] : ["valueOf", "toString"];
                for (o2 = 0; o2 < a2.length; ++o2) if (r4 = t4[a2[o2]], i(r4) && (n4 = r4.call(t4), s(n4))) return n4;
                throw new c("No default value");
              }(t3, "default" === r3 ? "number" : r3);
            };
          }, 7916: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6080), o = r2(9565), i = r2(8981), a = r2(6319), u = r2(4209), c = r2(3517), s = r2(6198), l = r2(4659), f = r2(4527), p = r2(8563), h = r2(3085), y = r2(9539), d = r2(6837), g = Array;
            t2.exports = function(t3) {
              var e3 = c(this), r3 = arguments.length, v = r3 > 1 ? arguments[1] : void 0, m = void 0 !== v;
              m && (v = n2(v, r3 > 2 ? arguments[2] : void 0));
              var b, w, S, O, M, x, _ = i(t3), E = h(_), j = 0;
              if (!E || this === g && u(E)) for (b = s(_), w = e3 ? new this(b) : g(b); b > j; j++) x = m ? v(_[j], j) : _[j], l(w, j, x);
              else for (w = e3 ? new this() : [], M = (O = p(_, E)).next; !(S = o(M, O)).done; j++) {
                try {
                  d(j);
                } catch (t4) {
                  y(O, "throw", t4);
                }
                x = m ? a(O, v, [S.value, j], true) : S.value;
                try {
                  l(w, j, x);
                } catch (t4) {
                  y(O, "throw", t4);
                }
              }
              return f(w, j), w;
            };
          }, 7979: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(8551);
            t2.exports = function() {
              var t3 = n2(this), e3 = "";
              return t3.hasIndices && (e3 += "d"), t3.global && (e3 += "g"), t3.ignoreCase && (e3 += "i"), t3.multiline && (e3 += "m"), t3.dotAll && (e3 += "s"), t3.unicode && (e3 += "u"), t3.unicodeSets && (e3 += "v"), t3.sticky && (e3 += "y"), e3;
            };
          }, 8014: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(1291), o = Math.min;
            t2.exports = function(t3) {
              var e3 = n2(t3);
              return e3 > 0 ? o(e3, 9007199254740991) : 0;
            };
          }, 8037: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(1953), o = r2(863), i = r2(5247), a = r2(2903);
            t2.exports = function(t3, e3) {
              if (!i(t3)) throw new n2("Assertion failed: `O` must be an Object");
              if (!a(e3)) throw new n2("Assertion failed: `P` must be a Property Key");
              return o(t3, e3);
            };
          }, 8082: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(4379);
            t2.exports = function() {
              return n2() && !!Symbol.toStringTag;
            };
          }, 8156: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6518), o = r2(533).start;
            n2({ target: "String", proto: true, forced: r2(3063) }, { padStart: function(t3) {
              return o(this, t3, arguments.length > 1 ? arguments[1] : void 0);
            } });
          }, 8183: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9504), o = r2(1291), i = r2(655), a = r2(7750), u = n2("".charAt), c = n2("".charCodeAt), s = n2("".slice), l = function(t3) {
              return function(e3, r3) {
                var n3, l2, f = i(a(e3)), p = o(r3), h = f.length;
                return p < 0 || p >= h ? t3 ? "" : void 0 : (n3 = c(f, p)) < 55296 || n3 > 56319 || p + 1 === h || (l2 = c(f, p + 1)) < 56320 || l2 > 57343 ? t3 ? u(f, p) : n3 : t3 ? s(f, p, p + 2) : l2 - 56320 + (n3 - 55296 << 10) + 65536;
              };
            };
            t2.exports = { codeAt: l(false), charAt: l(true) };
          }, 8227: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(4576), o = r2(5745), i = r2(9297), a = r2(3392), u = r2(4495), c = r2(7040), s = n2.Symbol, l = o("wks"), f = c ? s.for || s : s && s.withoutSetter || a;
            t2.exports = function(t3) {
              return i(l, t3) || (l[t3] = u && i(s, t3) ? s[t3] : f("Symbol." + t3)), l[t3];
            };
          }, 8235: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9504), o = r2(9297), i = SyntaxError, a = parseInt, u = String.fromCharCode, c = n2("".charAt), s = n2("".slice), l = n2(/./.exec), f = { '\\"': '"', "\\\\": "\\", "\\/": "/", "\\b": "\b", "\\f": "\f", "\\n": "\n", "\\r": "\r", "\\t": "	" }, p = /^[\da-f]{4}$/i, h = /^[\u0000-\u001F]$/;
            t2.exports = function(t3, e3) {
              for (var r3 = true, n3 = ""; e3 < t3.length; ) {
                var y = c(t3, e3);
                if ("\\" === y) {
                  var d = s(t3, e3, e3 + 2);
                  if (o(f, d)) n3 += f[d], e3 += 2;
                  else {
                    if ("\\u" !== d) throw new i('Unknown escape sequence: "' + d + '"');
                    var g = s(t3, e3 += 2, e3 + 4);
                    if (!l(p, g)) throw new i("Bad Unicode escape at: " + e3);
                    n3 += u(a(g, 16)), e3 += 4;
                  }
                } else {
                  if ('"' === y) {
                    r3 = false, e3++;
                    break;
                  }
                  if (l(h, y)) throw new i("Bad control character in string literal at: " + e3);
                  n3 += y, e3++;
                }
              }
              if (r3) throw new i("Unterminated string at: " + e3);
              return { value: n3, end: e3 };
            };
          }, 8242: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9565), o = r2(7751), i = r2(8227), a = r2(6840);
            t2.exports = function() {
              var t3 = o("Symbol"), e3 = t3 && t3.prototype, r3 = e3 && e3.valueOf, u = i("toPrimitive");
              e3 && !e3[u] && a(e3, u, function(t4) {
                return n2(r3, this);
              }, { arity: 1 });
            };
          }, 8299: function(t2, e2, r2) {
            "use strict";
            function n2(t3) {
              return n2 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, n2(t3);
            }
            var o, i = r2(9142), a = r2(157), u = r2(15), c = r2(2104), s = r2(6076), l = r2(1226), f = r2(1953), p = r2(7047), h = r2(4940), y = r2(4218), d = r2(9406), g = r2(8624), v = r2(6114), m = r2(7548), b = r2(9063), w = Function, S = function(t3) {
              try {
                return w('"use strict"; return (' + t3 + ").constructor;")();
              } catch (t4) {
              }
            }, O = r2(3581), M = r2(5049), x = function() {
              throw new f();
            }, _ = O ? function() {
              try {
                return x;
              } catch (t3) {
                try {
                  return O(arguments, "callee").get;
                } catch (t4) {
                  return x;
                }
              }
            }() : x, E = r2(377)(), j = r2(5586), k = r2(9302), C = r2(1622), A = r2(7052), P = r2(5118), T = {}, R = "undefined" != typeof Uint8Array && j ? j(Uint8Array) : o, B = { __proto__: null, "%AggregateError%": "undefined" == typeof AggregateError ? o : AggregateError, "%Array%": Array, "%ArrayBuffer%": "undefined" == typeof ArrayBuffer ? o : ArrayBuffer, "%ArrayIteratorPrototype%": E && j ? j([][Symbol.iterator]()) : o, "%AsyncFromSyncIteratorPrototype%": o, "%AsyncFunction%": T, "%AsyncGenerator%": T, "%AsyncGeneratorFunction%": T, "%AsyncIteratorPrototype%": T, "%Atomics%": "undefined" == typeof Atomics ? o : Atomics, "%BigInt%": "undefined" == typeof BigInt ? o : BigInt, "%BigInt64Array%": "undefined" == typeof BigInt64Array ? o : BigInt64Array, "%BigUint64Array%": "undefined" == typeof BigUint64Array ? o : BigUint64Array, "%Boolean%": Boolean, "%DataView%": "undefined" == typeof DataView ? o : DataView, "%Date%": Date, "%decodeURI%": decodeURI, "%decodeURIComponent%": decodeURIComponent, "%encodeURI%": encodeURI, "%encodeURIComponent%": encodeURIComponent, "%Error%": a, "%eval%": eval, "%EvalError%": u, "%Float16Array%": "undefined" == typeof Float16Array ? o : Float16Array, "%Float32Array%": "undefined" == typeof Float32Array ? o : Float32Array, "%Float64Array%": "undefined" == typeof Float64Array ? o : Float64Array, "%FinalizationRegistry%": "undefined" == typeof FinalizationRegistry ? o : FinalizationRegistry, "%Function%": w, "%GeneratorFunction%": T, "%Int8Array%": "undefined" == typeof Int8Array ? o : Int8Array, "%Int16Array%": "undefined" == typeof Int16Array ? o : Int16Array, "%Int32Array%": "undefined" == typeof Int32Array ? o : Int32Array, "%isFinite%": isFinite, "%isNaN%": isNaN, "%IteratorPrototype%": E && j ? j(j([][Symbol.iterator]())) : o, "%JSON%": "object" === ("undefined" == typeof JSON ? "undefined" : n2(JSON)) ? JSON : o, "%Map%": "undefined" == typeof Map ? o : Map, "%MapIteratorPrototype%": "undefined" != typeof Map && E && j ? j((/* @__PURE__ */ new Map())[Symbol.iterator]()) : o, "%Math%": Math, "%Number%": Number, "%Object%": i, "%Object.getOwnPropertyDescriptor%": O, "%parseFloat%": parseFloat, "%parseInt%": parseInt, "%Promise%": "undefined" == typeof Promise ? o : Promise, "%Proxy%": "undefined" == typeof Proxy ? o : Proxy, "%RangeError%": c, "%ReferenceError%": s, "%Reflect%": "undefined" == typeof Reflect ? o : Reflect, "%RegExp%": RegExp, "%Set%": "undefined" == typeof Set ? o : Set, "%SetIteratorPrototype%": "undefined" != typeof Set && E && j ? j((/* @__PURE__ */ new Set())[Symbol.iterator]()) : o, "%SharedArrayBuffer%": "undefined" == typeof SharedArrayBuffer ? o : SharedArrayBuffer, "%String%": String, "%StringIteratorPrototype%": E && j ? j(""[Symbol.iterator]()) : o, "%Symbol%": E ? Symbol : o, "%SyntaxError%": l, "%ThrowTypeError%": _, "%TypedArray%": R, "%TypeError%": f, "%Uint8Array%": "undefined" == typeof Uint8Array ? o : Uint8Array, "%Uint8ClampedArray%": "undefined" == typeof Uint8ClampedArray ? o : Uint8ClampedArray, "%Uint16Array%": "undefined" == typeof Uint16Array ? o : Uint16Array, "%Uint32Array%": "undefined" == typeof Uint32Array ? o : Uint32Array, "%URIError%": p, "%WeakMap%": "undefined" == typeof WeakMap ? o : WeakMap, "%WeakRef%": "undefined" == typeof WeakRef ? o : WeakRef, "%WeakSet%": "undefined" == typeof WeakSet ? o : WeakSet, "%Function.prototype.call%": P, "%Function.prototype.apply%": A, "%Object.defineProperty%": M, "%Object.getPrototypeOf%": k, "%Math.abs%": h, "%Math.floor%": y, "%Math.max%": d, "%Math.min%": g, "%Math.pow%": v, "%Math.round%": m, "%Math.sign%": b, "%Reflect.getPrototypeOf%": C };
            if (j) try {
              null.error;
            } catch (t3) {
              var I = j(j(t3));
              B["%Error.prototype%"] = I;
            }
            var D = function t3(e3) {
              var r3;
              if ("%AsyncFunction%" === e3) r3 = S("async function () {}");
              else if ("%GeneratorFunction%" === e3) r3 = S("function* () {}");
              else if ("%AsyncGeneratorFunction%" === e3) r3 = S("async function* () {}");
              else if ("%AsyncGenerator%" === e3) {
                var n3 = t3("%AsyncGeneratorFunction%");
                n3 && (r3 = n3.prototype);
              } else if ("%AsyncIteratorPrototype%" === e3) {
                var o2 = t3("%AsyncGenerator%");
                o2 && j && (r3 = j(o2.prototype));
              }
              return B[e3] = r3, r3;
            }, L = { __proto__: null, "%ArrayBufferPrototype%": ["ArrayBuffer", "prototype"], "%ArrayPrototype%": ["Array", "prototype"], "%ArrayProto_entries%": ["Array", "prototype", "entries"], "%ArrayProto_forEach%": ["Array", "prototype", "forEach"], "%ArrayProto_keys%": ["Array", "prototype", "keys"], "%ArrayProto_values%": ["Array", "prototype", "values"], "%AsyncFunctionPrototype%": ["AsyncFunction", "prototype"], "%AsyncGenerator%": ["AsyncGeneratorFunction", "prototype"], "%AsyncGeneratorPrototype%": ["AsyncGeneratorFunction", "prototype", "prototype"], "%BooleanPrototype%": ["Boolean", "prototype"], "%DataViewPrototype%": ["DataView", "prototype"], "%DatePrototype%": ["Date", "prototype"], "%ErrorPrototype%": ["Error", "prototype"], "%EvalErrorPrototype%": ["EvalError", "prototype"], "%Float32ArrayPrototype%": ["Float32Array", "prototype"], "%Float64ArrayPrototype%": ["Float64Array", "prototype"], "%FunctionPrototype%": ["Function", "prototype"], "%Generator%": ["GeneratorFunction", "prototype"], "%GeneratorPrototype%": ["GeneratorFunction", "prototype", "prototype"], "%Int8ArrayPrototype%": ["Int8Array", "prototype"], "%Int16ArrayPrototype%": ["Int16Array", "prototype"], "%Int32ArrayPrototype%": ["Int32Array", "prototype"], "%JSONParse%": ["JSON", "parse"], "%JSONStringify%": ["JSON", "stringify"], "%MapPrototype%": ["Map", "prototype"], "%NumberPrototype%": ["Number", "prototype"], "%ObjectPrototype%": ["Object", "prototype"], "%ObjProto_toString%": ["Object", "prototype", "toString"], "%ObjProto_valueOf%": ["Object", "prototype", "valueOf"], "%PromisePrototype%": ["Promise", "prototype"], "%PromiseProto_then%": ["Promise", "prototype", "then"], "%Promise_all%": ["Promise", "all"], "%Promise_reject%": ["Promise", "reject"], "%Promise_resolve%": ["Promise", "resolve"], "%RangeErrorPrototype%": ["RangeError", "prototype"], "%ReferenceErrorPrototype%": ["ReferenceError", "prototype"], "%RegExpPrototype%": ["RegExp", "prototype"], "%SetPrototype%": ["Set", "prototype"], "%SharedArrayBufferPrototype%": ["SharedArrayBuffer", "prototype"], "%StringPrototype%": ["String", "prototype"], "%SymbolPrototype%": ["Symbol", "prototype"], "%SyntaxErrorPrototype%": ["SyntaxError", "prototype"], "%TypedArrayPrototype%": ["TypedArray", "prototype"], "%TypeErrorPrototype%": ["TypeError", "prototype"], "%Uint8ArrayPrototype%": ["Uint8Array", "prototype"], "%Uint8ClampedArrayPrototype%": ["Uint8ClampedArray", "prototype"], "%Uint16ArrayPrototype%": ["Uint16Array", "prototype"], "%Uint32ArrayPrototype%": ["Uint32Array", "prototype"], "%URIErrorPrototype%": ["URIError", "prototype"], "%WeakMapPrototype%": ["WeakMap", "prototype"], "%WeakSetPrototype%": ["WeakSet", "prototype"] }, F = r2(5465), N = r2(863), z = F.call(P, Array.prototype.concat), W = F.call(A, Array.prototype.splice), G = F.call(P, String.prototype.replace), H = F.call(P, String.prototype.slice), q = F.call(P, RegExp.prototype.exec), $ = /[^%.[\]]+|\[(?:(-?\d+(?:\.\d+)?)|(["'])((?:(?!\2)[^\\]|\\.)*?)\2)\]|(?=(?:\.|\[\])(?:\.|\[\]|%$))/g, Y = /\\(\\)?/g, U = function(t3, e3) {
              var r3, n3 = t3;
              if (N(L, n3) && (n3 = "%" + (r3 = L[n3])[0] + "%"), N(B, n3)) {
                var o2 = B[n3];
                if (o2 === T && (o2 = D(n3)), void 0 === o2 && !e3) throw new f("intrinsic " + t3 + " exists, but is not available. Please file an issue!");
                return { alias: r3, name: n3, value: o2 };
              }
              throw new l("intrinsic " + t3 + " does not exist!");
            };
            t2.exports = function(t3, e3) {
              if ("string" != typeof t3 || 0 === t3.length) throw new f("intrinsic name must be a non-empty string");
              if (arguments.length > 1 && "boolean" != typeof e3) throw new f('"allowMissing" argument must be a boolean');
              if (null === q(/^%?[^%]*%?$/, t3)) throw new l("`%` may not be present anywhere but at the beginning and end of the intrinsic name");
              var r3 = function(t4) {
                var e4 = H(t4, 0, 1), r4 = H(t4, -1);
                if ("%" === e4 && "%" !== r4) throw new l("invalid intrinsic syntax, expected closing `%`");
                if ("%" === r4 && "%" !== e4) throw new l("invalid intrinsic syntax, expected opening `%`");
                var n4 = [];
                return G(t4, $, function(t5, e5, r5, o3) {
                  n4[n4.length] = r5 ? G(o3, Y, "$1") : e5 || t5;
                }), n4;
              }(t3), n3 = r3.length > 0 ? r3[0] : "", o2 = U("%" + n3 + "%", e3), i2 = o2.name, a2 = o2.value, u2 = false, c2 = o2.alias;
              c2 && (n3 = c2[0], W(r3, z([0, 1], c2)));
              for (var s2 = 1, p2 = true; s2 < r3.length; s2 += 1) {
                var h2 = r3[s2], y2 = H(h2, 0, 1), d2 = H(h2, -1);
                if (('"' === y2 || "'" === y2 || "`" === y2 || '"' === d2 || "'" === d2 || "`" === d2) && y2 !== d2) throw new l("property names with quotes must have matching quotes");
                if ("constructor" !== h2 && p2 || (u2 = true), N(B, i2 = "%" + (n3 += "." + h2) + "%")) a2 = B[i2];
                else if (null != a2) {
                  if (!(h2 in a2)) {
                    if (!e3) throw new f("base intrinsic for " + t3 + " exists, but the property is not available.");
                    return;
                  }
                  if (O && s2 + 1 >= r3.length) {
                    var g2 = O(a2, h2);
                    a2 = (p2 = !!g2) && "get" in g2 && !("originalValue" in g2.get) ? g2.get : a2[h2];
                  } else p2 = N(a2, h2), a2 = a2[h2];
                  p2 && !u2 && (B[i2] = a2);
                }
              }
              return a2;
            };
          }, 8475: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(3190), o = r2(1945), i = n2("RegExp.prototype.exec"), a = r2(1953);
            t2.exports = function(t3) {
              if (!o(t3)) throw new a("`regex` must be a RegExp");
              return function(e3) {
                return null !== i(t3, e3);
              };
            };
          }, 8480: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(1828), o = r2(8727).concat("length", "prototype");
            e2.f = Object.getOwnPropertyNames || function(t3) {
              return n2(t3, o);
            };
          }, 8551: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(34), o = String, i = TypeError;
            t2.exports = function(t3) {
              if (n2(t3)) return t3;
              throw new i(o(t3) + " is not an object");
            };
          }, 8563: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9565), o = r2(4901), i = r2(8551), a = r2(6823), u = r2(3085), c = TypeError;
            t2.exports = function(t3, e3) {
              var r3 = arguments.length < 2 ? u(t3) : e3;
              if (o(r3)) return i(n2(r3, t3));
              throw new c(a(t3) + " is not iterable");
            };
          }, 8622: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(4576), o = r2(4901), i = n2.WeakMap;
            t2.exports = o(i) && /native code/.test(String(i));
          }, 8624: function(t2) {
            "use strict";
            t2.exports = Math.min;
          }, 8657: function(t2, e2, r2) {
            function n2(t3) {
              return n2 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, n2(t3);
            }
            var o = "function" == typeof Map && Map.prototype, i = Object.getOwnPropertyDescriptor && o ? Object.getOwnPropertyDescriptor(Map.prototype, "size") : null, a = o && i && "function" == typeof i.get ? i.get : null, u = o && Map.prototype.forEach, c = "function" == typeof Set && Set.prototype, s = Object.getOwnPropertyDescriptor && c ? Object.getOwnPropertyDescriptor(Set.prototype, "size") : null, l = c && s && "function" == typeof s.get ? s.get : null, f = c && Set.prototype.forEach, p = "function" == typeof WeakMap && WeakMap.prototype ? WeakMap.prototype.has : null, h = "function" == typeof WeakSet && WeakSet.prototype ? WeakSet.prototype.has : null, y = "function" == typeof WeakRef && WeakRef.prototype ? WeakRef.prototype.deref : null, d = Boolean.prototype.valueOf, g = Object.prototype.toString, v = Function.prototype.toString, m = String.prototype.match, b = String.prototype.slice, w = String.prototype.replace, S = String.prototype.toUpperCase, O = String.prototype.toLowerCase, M = RegExp.prototype.test, x = Array.prototype.concat, _ = Array.prototype.join, E = Array.prototype.slice, j = Math.floor, k = "function" == typeof BigInt ? BigInt.prototype.valueOf : null, C = Object.getOwnPropertySymbols, A = "function" == typeof Symbol && "symbol" === n2(Symbol.iterator) ? Symbol.prototype.toString : null, P = "function" == typeof Symbol && "object" === n2(Symbol.iterator), T = "function" == typeof Symbol && Symbol.toStringTag && (n2(Symbol.toStringTag), 1) ? Symbol.toStringTag : null, R = Object.prototype.propertyIsEnumerable, B = ("function" == typeof Reflect ? Reflect.getPrototypeOf : Object.getPrototypeOf) || ([].__proto__ === Array.prototype ? function(t3) {
              return t3.__proto__;
            } : null);
            function I(t3, e3) {
              if (t3 === 1 / 0 || t3 === -1 / 0 || t3 != t3 || t3 && t3 > -1e3 && t3 < 1e3 || M.call(/e/, e3)) return e3;
              var r3 = /[0-9](?=(?:[0-9]{3})+(?![0-9]))/g;
              if ("number" == typeof t3) {
                var n3 = t3 < 0 ? -j(-t3) : j(t3);
                if (n3 !== t3) {
                  var o2 = String(n3), i2 = b.call(e3, o2.length + 1);
                  return w.call(o2, r3, "$&_") + "." + w.call(w.call(i2, /([0-9]{3})/g, "$&_"), /_$/, "");
                }
              }
              return w.call(e3, r3, "$&_");
            }
            var D = r2(2634), L = D.custom, F = Y(L) ? L : null, N = { __proto__: null, double: '"', single: "'" }, z = { __proto__: null, double: /(["\\])/g, single: /(['\\])/g };
            function W(t3, e3, r3) {
              var n3 = r3.quoteStyle || e3, o2 = N[n3];
              return o2 + t3 + o2;
            }
            function G(t3) {
              return w.call(String(t3), /"/g, "&quot;");
            }
            function H(t3) {
              return !T || !("object" === n2(t3) && (T in t3 || void 0 !== t3[T]));
            }
            function q(t3) {
              return "[object Array]" === V(t3) && H(t3);
            }
            function $(t3) {
              return "[object RegExp]" === V(t3) && H(t3);
            }
            function Y(t3) {
              if (P) return t3 && "object" === n2(t3) && t3 instanceof Symbol;
              if ("symbol" === n2(t3)) return true;
              if (!t3 || "object" !== n2(t3) || !A) return false;
              try {
                return A.call(t3), true;
              } catch (t4) {
              }
              return false;
            }
            t2.exports = function t3(e3, o2, i2, c2) {
              var s2 = o2 || {};
              if (J(s2, "quoteStyle") && !J(N, s2.quoteStyle)) throw new TypeError('option "quoteStyle" must be "single" or "double"');
              if (J(s2, "maxStringLength") && ("number" == typeof s2.maxStringLength ? s2.maxStringLength < 0 && s2.maxStringLength !== 1 / 0 : null !== s2.maxStringLength)) throw new TypeError('option "maxStringLength", if provided, must be a positive integer, Infinity, or `null`');
              var g2 = !J(s2, "customInspect") || s2.customInspect;
              if ("boolean" != typeof g2 && "symbol" !== g2) throw new TypeError("option \"customInspect\", if provided, must be `true`, `false`, or `'symbol'`");
              if (J(s2, "indent") && null !== s2.indent && "	" !== s2.indent && !(parseInt(s2.indent, 10) === s2.indent && s2.indent > 0)) throw new TypeError('option "indent" must be "\\t", an integer > 0, or `null`');
              if (J(s2, "numericSeparator") && "boolean" != typeof s2.numericSeparator) throw new TypeError('option "numericSeparator", if provided, must be `true` or `false`');
              var S2 = s2.numericSeparator;
              if (void 0 === e3) return "undefined";
              if (null === e3) return "null";
              if ("boolean" == typeof e3) return e3 ? "true" : "false";
              if ("string" == typeof e3) return K(e3, s2);
              if ("number" == typeof e3) {
                if (0 === e3) return 1 / 0 / e3 > 0 ? "0" : "-0";
                var M2 = String(e3);
                return S2 ? I(e3, M2) : M2;
              }
              if ("bigint" == typeof e3) {
                var j2 = String(e3) + "n";
                return S2 ? I(e3, j2) : j2;
              }
              var C2 = void 0 === s2.depth ? 5 : s2.depth;
              if (void 0 === i2 && (i2 = 0), i2 >= C2 && C2 > 0 && "object" === n2(e3)) return q(e3) ? "[Array]" : "[Object]";
              var L2, z2 = function(t4, e4) {
                var r3;
                if ("	" === t4.indent) r3 = "	";
                else {
                  if (!("number" == typeof t4.indent && t4.indent > 0)) return null;
                  r3 = _.call(Array(t4.indent + 1), " ");
                }
                return { base: r3, prev: _.call(Array(e4 + 1), r3) };
              }(s2, i2);
              if (void 0 === c2) c2 = [];
              else if (X(c2, e3) >= 0) return "[Circular]";
              function U2(e4, r3, n3) {
                if (r3 && (c2 = E.call(c2)).push(r3), n3) {
                  var o3 = { depth: s2.depth };
                  return J(s2, "quoteStyle") && (o3.quoteStyle = s2.quoteStyle), t3(e4, o3, i2 + 1, c2);
                }
                return t3(e4, s2, i2 + 1, c2);
              }
              if ("function" == typeof e3 && !$(e3)) {
                var Q2 = function(t4) {
                  if (t4.name) return t4.name;
                  var e4 = m.call(v.call(t4), /^function\s*([\w$]+)/);
                  return e4 ? e4[1] : null;
                }(e3), ot = nt(e3, U2);
                return "[Function" + (Q2 ? ": " + Q2 : " (anonymous)") + "]" + (ot.length > 0 ? " { " + _.call(ot, ", ") + " }" : "");
              }
              if (Y(e3)) {
                var it = P ? w.call(String(e3), /^(Symbol\(.*\))_[^)]*$/, "$1") : A.call(e3);
                return "object" !== n2(e3) || P ? it : Z(it);
              }
              if ((L2 = e3) && "object" === n2(L2) && ("undefined" != typeof HTMLElement && L2 instanceof HTMLElement || "string" == typeof L2.nodeName && "function" == typeof L2.getAttribute)) {
                for (var at = "<" + O.call(String(e3.nodeName)), ut = e3.attributes || [], ct = 0; ct < ut.length; ct++) at += " " + ut[ct].name + "=" + W(G(ut[ct].value), "double", s2);
                return at += ">", e3.childNodes && e3.childNodes.length && (at += "..."), at + "</" + O.call(String(e3.nodeName)) + ">";
              }
              if (q(e3)) {
                if (0 === e3.length) return "[]";
                var st = nt(e3, U2);
                return z2 && !function(t4) {
                  for (var e4 = 0; e4 < t4.length; e4++) if (X(t4[e4], "\n") >= 0) return false;
                  return true;
                }(st) ? "[" + rt(st, z2) + "]" : "[ " + _.call(st, ", ") + " ]";
              }
              if (function(t4) {
                return "[object Error]" === V(t4) && H(t4);
              }(e3)) {
                var lt = nt(e3, U2);
                return "cause" in Error.prototype || !("cause" in e3) || R.call(e3, "cause") ? 0 === lt.length ? "[" + String(e3) + "]" : "{ [" + String(e3) + "] " + _.call(lt, ", ") + " }" : "{ [" + String(e3) + "] " + _.call(x.call("[cause]: " + U2(e3.cause), lt), ", ") + " }";
              }
              if ("object" === n2(e3) && g2) {
                if (F && "function" == typeof e3[F] && D) return D(e3, { depth: C2 - i2 });
                if ("symbol" !== g2 && "function" == typeof e3.inspect) return e3.inspect();
              }
              if (function(t4) {
                if (!a || !t4 || "object" !== n2(t4)) return false;
                try {
                  a.call(t4);
                  try {
                    l.call(t4);
                  } catch (t5) {
                    return true;
                  }
                  return t4 instanceof Map;
                } catch (t5) {
                }
                return false;
              }(e3)) {
                var ft = [];
                return u && u.call(e3, function(t4, r3) {
                  ft.push(U2(r3, e3, true) + " => " + U2(t4, e3));
                }), et("Map", a.call(e3), ft, z2);
              }
              if (function(t4) {
                if (!l || !t4 || "object" !== n2(t4)) return false;
                try {
                  l.call(t4);
                  try {
                    a.call(t4);
                  } catch (t5) {
                    return true;
                  }
                  return t4 instanceof Set;
                } catch (t5) {
                }
                return false;
              }(e3)) {
                var pt = [];
                return f && f.call(e3, function(t4) {
                  pt.push(U2(t4, e3));
                }), et("Set", l.call(e3), pt, z2);
              }
              if (function(t4) {
                if (!p || !t4 || "object" !== n2(t4)) return false;
                try {
                  p.call(t4, p);
                  try {
                    h.call(t4, h);
                  } catch (t5) {
                    return true;
                  }
                  return t4 instanceof WeakMap;
                } catch (t5) {
                }
                return false;
              }(e3)) return tt("WeakMap");
              if (function(t4) {
                if (!h || !t4 || "object" !== n2(t4)) return false;
                try {
                  h.call(t4, h);
                  try {
                    p.call(t4, p);
                  } catch (t5) {
                    return true;
                  }
                  return t4 instanceof WeakSet;
                } catch (t5) {
                }
                return false;
              }(e3)) return tt("WeakSet");
              if (function(t4) {
                if (!y || !t4 || "object" !== n2(t4)) return false;
                try {
                  return y.call(t4), true;
                } catch (t5) {
                }
                return false;
              }(e3)) return tt("WeakRef");
              if (function(t4) {
                return "[object Number]" === V(t4) && H(t4);
              }(e3)) return Z(U2(Number(e3)));
              if (function(t4) {
                if (!t4 || "object" !== n2(t4) || !k) return false;
                try {
                  return k.call(t4), true;
                } catch (t5) {
                }
                return false;
              }(e3)) return Z(U2(k.call(e3)));
              if (function(t4) {
                return "[object Boolean]" === V(t4) && H(t4);
              }(e3)) return Z(d.call(e3));
              if (function(t4) {
                return "[object String]" === V(t4) && H(t4);
              }(e3)) return Z(U2(String(e3)));
              if ("undefined" != typeof window && e3 === window) return "{ [object Window] }";
              if ("undefined" != typeof globalThis && e3 === globalThis || void 0 !== r2.g && e3 === r2.g) return "{ [object globalThis] }";
              if (!function(t4) {
                return "[object Date]" === V(t4) && H(t4);
              }(e3) && !$(e3)) {
                var ht = nt(e3, U2), yt = B ? B(e3) === Object.prototype : e3 instanceof Object || e3.constructor === Object, dt = e3 instanceof Object ? "" : "null prototype", gt = !yt && T && Object(e3) === e3 && T in e3 ? b.call(V(e3), 8, -1) : dt ? "Object" : "", vt = (yt || "function" != typeof e3.constructor ? "" : e3.constructor.name ? e3.constructor.name + " " : "") + (gt || dt ? "[" + _.call(x.call([], gt || [], dt || []), ": ") + "] " : "");
                return 0 === ht.length ? vt + "{}" : z2 ? vt + "{" + rt(ht, z2) + "}" : vt + "{ " + _.call(ht, ", ") + " }";
              }
              return String(e3);
            };
            var U = Object.prototype.hasOwnProperty || function(t3) {
              return t3 in this;
            };
            function J(t3, e3) {
              return U.call(t3, e3);
            }
            function V(t3) {
              return g.call(t3);
            }
            function X(t3, e3) {
              if (t3.indexOf) return t3.indexOf(e3);
              for (var r3 = 0, n3 = t3.length; r3 < n3; r3++) if (t3[r3] === e3) return r3;
              return -1;
            }
            function K(t3, e3) {
              if (t3.length > e3.maxStringLength) {
                var r3 = t3.length - e3.maxStringLength, n3 = "... " + r3 + " more character" + (r3 > 1 ? "s" : "");
                return K(b.call(t3, 0, e3.maxStringLength), e3) + n3;
              }
              var o2 = z[e3.quoteStyle || "single"];
              return o2.lastIndex = 0, W(w.call(w.call(t3, o2, "\\$1"), /[\x00-\x1f]/g, Q), "single", e3);
            }
            function Q(t3) {
              var e3 = t3.charCodeAt(0), r3 = { 8: "b", 9: "t", 10: "n", 12: "f", 13: "r" }[e3];
              return r3 ? "\\" + r3 : "\\x" + (e3 < 16 ? "0" : "") + S.call(e3.toString(16));
            }
            function Z(t3) {
              return "Object(" + t3 + ")";
            }
            function tt(t3) {
              return t3 + " { ? }";
            }
            function et(t3, e3, r3, n3) {
              return t3 + " (" + e3 + ") {" + (n3 ? rt(r3, n3) : _.call(r3, ", ")) + "}";
            }
            function rt(t3, e3) {
              if (0 === t3.length) return "";
              var r3 = "\n" + e3.prev + e3.base;
              return r3 + _.call(t3, "," + r3) + "\n" + e3.prev;
            }
            function nt(t3, e3) {
              var r3 = q(t3), n3 = [];
              if (r3) {
                n3.length = t3.length;
                for (var o2 = 0; o2 < t3.length; o2++) n3[o2] = J(t3, o2) ? e3(t3[o2], t3) : "";
              }
              var i2, a2 = "function" == typeof C ? C(t3) : [];
              if (P) {
                i2 = {};
                for (var u2 = 0; u2 < a2.length; u2++) i2["$" + a2[u2]] = a2[u2];
              }
              for (var c2 in t3) J(t3, c2) && (r3 && String(Number(c2)) === c2 && c2 < t3.length || P && i2["$" + c2] instanceof Symbol || (M.call(/[^\w$]/, c2) ? n3.push(e3(c2, t3) + ": " + e3(t3[c2], t3)) : n3.push(c2 + ": " + e3(t3[c2], t3))));
              if ("function" == typeof C) for (var s2 = 0; s2 < a2.length; s2++) R.call(t3, a2[s2]) && n3.push("[" + e3(a2[s2]) + "]: " + e3(t3[a2[s2]], t3));
              return n3;
            }
          }, 8686: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(3724), o = r2(9039);
            t2.exports = n2 && o(function() {
              return 42 !== Object.defineProperty(function() {
              }, "prototype", { value: 42, writable: false }).prototype;
            });
          }, 8727: function(t2) {
            "use strict";
            t2.exports = ["constructor", "hasOwnProperty", "isPrototypeOf", "propertyIsEnumerable", "toLocaleString", "toString", "valueOf"];
          }, 8773: function(t2, e2) {
            "use strict";
            var r2 = {}.propertyIsEnumerable, n2 = Object.getOwnPropertyDescriptor, o = n2 && !r2.call({ 1: 2 }, 1);
            e2.f = o ? function(t3) {
              var e3 = n2(this, t3);
              return !!e3 && e3.enumerable;
            } : r2;
          }, 8950: function(t2, e2, r2) {
            "use strict";
            function n2(t3) {
              return n2 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, n2(t3);
            }
            var o, i = r2(9472), a = r2(3581);
            try {
              o = [].__proto__ === Array.prototype;
            } catch (t3) {
              if (!t3 || "object" !== n2(t3) || !("code" in t3) || "ERR_PROTO_ACCESS" !== t3.code) throw t3;
            }
            var u = !!o && a && a(Object.prototype, "__proto__"), c = Object, s = c.getPrototypeOf;
            t2.exports = u && "function" == typeof u.get ? i([u.get]) : "function" == typeof s && function(t3) {
              return s(null == t3 ? t3 : c(t3));
            };
          }, 8981: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(7750), o = Object;
            t2.exports = function(t3) {
              return o(n2(t3));
            };
          }, 9039: function(t2) {
            "use strict";
            t2.exports = function(t3) {
              try {
                return !!t3();
              } catch (t4) {
                return true;
              }
            };
          }, 9063: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6681);
            t2.exports = function(t3) {
              return n2(t3) || 0 === t3 ? t3 : t3 < 0 ? -1 : 1;
            };
          }, 9085: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6518), o = r2(4213);
            n2({ target: "Object", stat: true, arity: 2, forced: Object.assign !== o }, { assign: o });
          }, 9142: function(t2) {
            "use strict";
            t2.exports = Object;
          }, 9167: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(4576);
            t2.exports = n2;
          }, 9213: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6080), o = r2(7055), i = r2(8981), a = r2(6198), u = r2(1469), c = r2(4659), s = function(t3) {
              var e3 = 1 === t3, r3 = 2 === t3, s2 = 3 === t3, l = 4 === t3, f = 6 === t3, p = 7 === t3, h = 5 === t3 || f;
              return function(y, d, g) {
                for (var v, m, b = i(y), w = o(b), S = a(w), O = n2(d, g), M = 0, x = 0, _ = e3 ? u(y, S) : r3 || p ? u(y, 0) : void 0; S > M; M++) if ((h || M in w) && (m = O(v = w[M], M, b), t3)) if (e3) c(_, M, m);
                else if (m) switch (t3) {
                  case 3:
                    return true;
                  case 5:
                    return v;
                  case 6:
                    return M;
                  case 2:
                    c(_, x++, v);
                }
                else switch (t3) {
                  case 4:
                    return false;
                  case 7:
                    c(_, x++, v);
                }
                return f ? -1 : s2 || l ? l : _;
              };
            };
            t2.exports = { forEach: s(0), map: s(1), filter: s(2), some: s(3), every: s(4), find: s(5), findIndex: s(6), filterReject: s(7) };
          }, 9267: function(t2) {
            "use strict";
            function e2(t3) {
              return e2 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, e2(t3);
            }
            var r2 = Object.prototype.toString;
            t2.exports = function(t3) {
              var n2 = r2.call(t3), o = "[object Arguments]" === n2;
              return o || (o = "[object Array]" !== n2 && null !== t3 && "object" === e2(t3) && "number" == typeof t3.length && t3.length >= 0 && "[object Function]" === r2.call(t3.callee)), o;
            };
          }, 9297: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9504), o = r2(8981), i = n2({}.hasOwnProperty);
            t2.exports = Object.hasOwn || function(t3, e3) {
              return i(o(t3), e3);
            };
          }, 9302: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9142);
            t2.exports = n2.getPrototypeOf || null;
          }, 9306: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(4901), o = r2(6823), i = TypeError;
            t2.exports = function(t3) {
              if (n2(t3)) return t3;
              throw new i(o(t3) + " is not a function");
            };
          }, 9406: function(t2) {
            "use strict";
            t2.exports = Math.max;
          }, 9433: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(4576), o = Object.defineProperty;
            t2.exports = function(t3, e3) {
              try {
                o(n2, t3, { value: e3, configurable: true, writable: true });
              } catch (r3) {
                n2[t3] = e3;
              }
              return e3;
            };
          }, 9472: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(5465), o = r2(1953), i = r2(5118), a = r2(1978);
            t2.exports = function(t3) {
              if (t3.length < 1 || "function" != typeof t3[0]) throw new o("a function is required");
              return a(n2, i, t3);
            };
          }, 9479: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(3724), o = r2(2106), i = r2(5213), a = r2(7979);
            n2 && !i.correct && (o(RegExp.prototype, "flags", { configurable: true, get: a }), i.correct = true);
          }, 9504: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(616), o = Function.prototype, i = o.call, a = n2 && o.bind.bind(i, i);
            t2.exports = n2 ? a : function(t3) {
              return function() {
                return i.apply(t3, arguments);
              };
            };
          }, 9519: function(t2, e2, r2) {
            "use strict";
            var n2, o, i = r2(4576), a = r2(2839), u = i.process, c = i.Deno, s = u && u.versions || c && c.version, l = s && s.v8;
            l && (o = (n2 = l.split("."))[0] > 0 && n2[0] < 4 ? 1 : +(n2[0] + n2[1])), !o && a && (!(n2 = a.match(/Edge\/(\d+)/)) || n2[1] >= 74) && (n2 = a.match(/Chrome\/(\d+)/)) && (o = +n2[1]), t2.exports = o;
          }, 9539: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(9565), o = r2(8551), i = r2(5966);
            t2.exports = function(t3, e3, r3) {
              var a, u;
              o(t3);
              try {
                if (!(a = i(t3, "return"))) {
                  if ("throw" === e3) throw r3;
                  return r3;
                }
                a = n2(a, t3);
              } catch (t4) {
                u = true, a = t4;
              }
              if ("throw" === e3) throw r3;
              if (u) throw a;
              return o(a), r3;
            };
          }, 9565: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(616), o = Function.prototype.call;
            t2.exports = n2 ? o.bind(o) : function() {
              return o.apply(o, arguments);
            };
          }, 9617: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(5397), o = r2(5610), i = r2(6198), a = function(t3) {
              return function(e3, r3, a2) {
                var u = n2(e3), c = i(u);
                if (0 === c) return !t3 && -1;
                var s, l = o(a2, c);
                if (t3 && r3 != r3) {
                  for (; c > l; ) if ((s = u[l++]) != s) return true;
                } else for (; c > l; l++) if ((t3 || l in u) && u[l] === r3) return t3 || l || 0;
                return !t3 && -1;
              };
            };
            t2.exports = { includes: a(true), indexOf: a(false) };
          }, 9666: function(t2) {
            "use strict";
            function e2(t3) {
              return e2 = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, e2(t3);
            }
            var r2, n2, o = Function.prototype.toString, i = "object" === ("undefined" == typeof Reflect ? "undefined" : e2(Reflect)) && null !== Reflect && Reflect.apply;
            if ("function" == typeof i && "function" == typeof Object.defineProperty) try {
              r2 = Object.defineProperty({}, "length", { get: function() {
                throw n2;
              } }), n2 = {}, i(function() {
                throw 42;
              }, null, r2);
            } catch (t3) {
              t3 !== n2 && (i = null);
            }
            else i = null;
            var a = /^\s*class\b/, u = function(t3) {
              try {
                var e3 = o.call(t3);
                return a.test(e3);
              } catch (t4) {
                return false;
              }
            }, c = function(t3) {
              try {
                return !u(t3) && (o.call(t3), true);
              } catch (t4) {
                return false;
              }
            }, s = Object.prototype.toString, l = "function" == typeof Symbol && !!Symbol.toStringTag, f = !(0 in [,]), p = function() {
              return false;
            };
            if ("object" === ("undefined" == typeof document ? "undefined" : e2(document))) {
              var h = document.all;
              s.call(h) === s.call(document.all) && (p = function(t3) {
                if ((f || !t3) && (void 0 === t3 || "object" === e2(t3))) try {
                  var r3 = s.call(t3);
                  return ("[object HTMLAllCollection]" === r3 || "[object HTML document.all class]" === r3 || "[object HTMLCollection]" === r3 || "[object Object]" === r3) && null == t3("");
                } catch (t4) {
                }
                return false;
              });
            }
            t2.exports = i ? function(t3) {
              if (p(t3)) return true;
              if (!t3) return false;
              if ("function" != typeof t3 && "object" !== e2(t3)) return false;
              try {
                i(t3, null, r2);
              } catch (t4) {
                if (t4 !== n2) return false;
              }
              return !u(t3) && c(t3);
            } : function(t3) {
              if (p(t3)) return true;
              if (!t3) return false;
              if ("function" != typeof t3 && "object" !== e2(t3)) return false;
              if (l) return c(t3);
              if (u(t3)) return false;
              var r3 = s.call(t3);
              return !("[object Function]" !== r3 && "[object GeneratorFunction]" !== r3 && !/^\[object HTML/.test(r3)) && c(t3);
            };
          }, 9773: function(t2, e2, r2) {
            "use strict";
            var n2 = r2(6518), o = r2(4495), i = r2(9039), a = r2(3717), u = r2(8981);
            n2({ target: "Object", stat: true, forced: !o || i(function() {
              a.f(1);
            }) }, { getOwnPropertySymbols: function(t3) {
              var e3 = a.f;
              return e3 ? e3(u(t3)) : [];
            } });
          } }, e = {};
          function r(n2) {
            var o = e[n2];
            if (void 0 !== o) return o.exports;
            var i = e[n2] = { exports: {} };
            return t[n2].call(i.exports, i, i.exports, r), i.exports;
          }
          r.n = function(t2) {
            var e2 = t2 && t2.__esModule ? function() {
              return t2.default;
            } : function() {
              return t2;
            };
            return r.d(e2, { a: e2 }), e2;
          }, r.d = function(t2, e2) {
            for (var n2 in e2) r.o(e2, n2) && !r.o(t2, n2) && Object.defineProperty(t2, n2, { enumerable: true, get: e2[n2] });
          }, r.g = function() {
            if ("object" == typeof globalThis) return globalThis;
            try {
              return this || new Function("return this")();
            } catch (t2) {
              if ("object" == typeof window) return window;
            }
          }(), r.o = function(t2, e2) {
            return Object.prototype.hasOwnProperty.call(t2, e2);
          }, r.r = function(t2) {
            "undefined" != typeof Symbol && Symbol.toStringTag && Object.defineProperty(t2, Symbol.toStringTag, { value: "Module" }), Object.defineProperty(t2, "__esModule", { value: true });
          };
          var n = {};
          return function() {
            "use strict";
            r(3771), r(113), r(3418), r(3792), r(5081), r(4444), r(1367), r(5914), r(9085), r(5506), r(6034), r(9479), r(1415), r(1699), r(7764), r(8156), r(1392), r(2675), r(3772);
          }(), function() {
            "use strict";
            r.r(n), r.d(n, { colorToCssString: function() {
              return $u;
            }, convertBg: function() {
              return zu;
            }, extend: function() {
              return Yu;
            }, getContrast: function() {
              return Gu;
            }, getDmBgColor: function() {
              return Hu;
            }, getDmFontColor: function() {
              return qu;
            }, htmlClass: function() {
              return l;
            }, init: function() {
              return Nu;
            }, reset: function() {
              return Uu;
            }, run: function() {
              return Fu;
            }, updateStyle: function() {
              return Wu;
            }, validate: function() {
              return Ju;
            } });
            var t2 = {};
            r.r(t2), r.d(t2, { color: function() {
              return Ot;
            }, colorBurn: function() {
              return dt;
            }, colorDodge: function() {
              return yt;
            }, darken: function() {
              return pt;
            }, difference: function() {
              return mt;
            }, exclusion: function() {
              return bt;
            }, hardLight: function() {
              return gt;
            }, hue: function() {
              return wt;
            }, lighten: function() {
              return ht;
            }, luminosity: function() {
              return Mt;
            }, multiply: function() {
              return st;
            }, normal: function() {
              return ct;
            }, overlay: function() {
              return ft;
            }, saturation: function() {
              return St;
            }, screen: function() {
              return lt;
            }, softLight: function() {
              return vt;
            } }), r(5755);
            var e2, o, i = "".concat((/* @__PURE__ */ new Date()).getTime()).concat(Math.floor(1e4 * Math.random())), a = "(prefers-color-scheme: dark)", u = "js_darkmode__", c = new RegExp("".concat(u, "\\d+")), s = "js_darkmode_style__".concat(i), l = "data_color_scheme_dark", f = "data-darkmode-color-".concat(i), p = "data-darkmode-bgcolor-".concat(i), h = "data-darkmode-original-color-".concat(i), y = "data-darkmode-original-bgcolor-".concat(i), d = "data-darkmode-bgimage-".concat(i), g = "data-darkmode-bggradient-mix-color-".concat(i), v = "data-darkmode-complementary-bgimagecolor-".concat(i), m = (null === (e2 = (o = window).getInnerHeight) || void 0 === e2 ? void 0 : e2.call(o)) || window.innerHeight || document.documentElement.clientHeight, b = { BG_COLOR: ["background-color", "background-image", "background"], TEXT_SHADOW: ["text-shadow"], TEXT_COLOR: ["-webkit-text-stroke", "-webkit-text-stroke-color", "text-decoration", "text-decoration-color", "text-emphasis-color", "color", "-webkit-text-fill-color"], BORDER_COLOR: ["border-image", "-webkit-border-image", "border", "border-top", "border-right", "border-bottom", "border-left", "border-color", "border-top-color", "border-right-color", "border-bottom-color", "border-left-color", "border-block-color", "border-block-start-color", "border-block-end-color", "border-inline-color", "border-inline-start-color", "border-inline-end-color", "outline", "outline-color", "box-shadow", "column-rule", "column-rule-color"] }, w = Object.keys(b).map(function(t3) {
              return b[t3].join("|");
            }).join("|").split("|"), S = ["TABLE", "TR", "TD", "TH"], O = / !important$/, M = /<\$#_SEMICOLON_#\$>/g, x = "\\b((rgba?)|((ok)?lch)|((ok)?lab)|(color))\\([^)]+\\)", _ = new RegExp(x, "i"), E = new RegExp(x, "ig"), j = /url\([^)]*\)/i, k = function(t3) {
              return t3.FIRST_PAGE_STYLE = "firstPageStyle", t3.OTHER_PAGE_STYLE = "otherPageStyle", t3.FIRST_PAGE_STYLE_NO_MQ = "firstPageStyleNoMQ", t3.OTHER_PAGE_STYLE_NO_MQ = "otherPageStyleNoMQ", t3;
            }({}), C = function(t3) {
              return t3.LOW_CONTRAST = "low-contrast", t3.TEXT_BG_GRADIENT = "text-bg-gradient", t3;
            }({}), A = { aliceblue: [240, 248, 255], antiquewhite: [250, 235, 215], aqua: [0, 255, 255], aquamarine: [127, 255, 212], azure: [240, 255, 255], beige: [245, 245, 220], bisque: [255, 228, 196], black: [0, 0, 0], blanchedalmond: [255, 235, 205], blue: [0, 0, 255], blueviolet: [138, 43, 226], brown: [165, 42, 42], burlywood: [222, 184, 135], cadetblue: [95, 158, 160], chartreuse: [127, 255, 0], chocolate: [210, 105, 30], coral: [255, 127, 80], cornflowerblue: [100, 149, 237], cornsilk: [255, 248, 220], crimson: [220, 20, 60], cyan: [0, 255, 255], darkblue: [0, 0, 139], darkcyan: [0, 139, 139], darkgoldenrod: [184, 134, 11], darkgray: [169, 169, 169], darkgreen: [0, 100, 0], darkgrey: [169, 169, 169], darkkhaki: [189, 183, 107], darkmagenta: [139, 0, 139], darkolivegreen: [85, 107, 47], darkorange: [255, 140, 0], darkorchid: [153, 50, 204], darkred: [139, 0, 0], darksalmon: [233, 150, 122], darkseagreen: [143, 188, 143], darkslateblue: [72, 61, 139], darkslategray: [47, 79, 79], darkslategrey: [47, 79, 79], darkturquoise: [0, 206, 209], darkviolet: [148, 0, 211], deeppink: [255, 20, 147], deepskyblue: [0, 191, 255], dimgray: [105, 105, 105], dimgrey: [105, 105, 105], dodgerblue: [30, 144, 255], firebrick: [178, 34, 34], floralwhite: [255, 250, 240], forestgreen: [34, 139, 34], fuchsia: [255, 0, 255], gainsboro: [220, 220, 220], ghostwhite: [248, 248, 255], gold: [255, 215, 0], goldenrod: [218, 165, 32], gray: [128, 128, 128], green: [0, 128, 0], greenyellow: [173, 255, 47], grey: [128, 128, 128], honeydew: [240, 255, 240], hotpink: [255, 105, 180], indianred: [205, 92, 92], indigo: [75, 0, 130], ivory: [255, 255, 240], khaki: [240, 230, 140], lavender: [230, 230, 250], lavenderblush: [255, 240, 245], lawngreen: [124, 252, 0], lemonchiffon: [255, 250, 205], lightblue: [173, 216, 230], lightcoral: [240, 128, 128], lightcyan: [224, 255, 255], lightgoldenrodyellow: [250, 250, 210], lightgray: [211, 211, 211], lightgreen: [144, 238, 144], lightgrey: [211, 211, 211], lightpink: [255, 182, 193], lightsalmon: [255, 160, 122], lightseagreen: [32, 178, 170], lightskyblue: [135, 206, 250], lightslategray: [119, 136, 153], lightslategrey: [119, 136, 153], lightsteelblue: [176, 196, 222], lightyellow: [255, 255, 224], lime: [0, 255, 0], limegreen: [50, 205, 50], linen: [250, 240, 230], magenta: [255, 0, 255], maroon: [128, 0, 0], mediumaquamarine: [102, 205, 170], mediumblue: [0, 0, 205], mediumorchid: [186, 85, 211], mediumpurple: [147, 112, 219], mediumseagreen: [60, 179, 113], mediumslateblue: [123, 104, 238], mediumspringgreen: [0, 250, 154], mediumturquoise: [72, 209, 204], mediumvioletred: [199, 21, 133], midnightblue: [25, 25, 112], mintcream: [245, 255, 250], mistyrose: [255, 228, 225], moccasin: [255, 228, 181], navajowhite: [255, 222, 173], navy: [0, 0, 128], oldlace: [253, 245, 230], olive: [128, 128, 0], olivedrab: [107, 142, 35], orange: [255, 165, 0], orangered: [255, 69, 0], orchid: [218, 112, 214], palegoldenrod: [238, 232, 170], palegreen: [152, 251, 152], paleturquoise: [175, 238, 238], palevioletred: [219, 112, 147], papayawhip: [255, 239, 213], peachpuff: [255, 218, 185], peru: [205, 133, 63], pink: [255, 192, 203], plum: [221, 160, 221], powderblue: [176, 224, 230], purple: [128, 0, 128], rebeccapurple: [102, 51, 153], red: [255, 0, 0], rosybrown: [188, 143, 143], royalblue: [65, 105, 225], saddlebrown: [139, 69, 19], salmon: [250, 128, 114], sandybrown: [244, 164, 96], seagreen: [46, 139, 87], seashell: [255, 245, 238], sienna: [160, 82, 45], silver: [192, 192, 192], skyblue: [135, 206, 235], slateblue: [106, 90, 205], slategray: [112, 128, 144], slategrey: [112, 128, 144], snow: [255, 250, 250], springgreen: [0, 255, 127], steelblue: [70, 130, 180], tan: [210, 180, 140], teal: [0, 128, 128], thistle: [216, 191, 216], tomato: [255, 99, 71], turquoise: [64, 224, 208], violet: [238, 130, 238], wheat: [245, 222, 179], white: [255, 255, 255], whitesmoke: [245, 245, 245], yellow: [255, 255, 0], yellowgreen: [154, 205, 50] };
            for (var P in A) Object.freeze(A[P]);
            var T = Object.freeze(A);
            function R(t3, e3, r2) {
              return { r: 255 * r2(t3.r / 255, e3.r / 255), g: 255 * r2(t3.g / 255, e3.g / 255), b: 255 * r2(t3.b / 255, e3.b / 255) };
            }
            function B(t3, e3) {
              return e3;
            }
            function I(t3, e3) {
              return t3 * e3;
            }
            function D(t3, e3) {
              return t3 + e3 - t3 * e3;
            }
            function L(t3, e3) {
              return G(e3, t3);
            }
            function F(t3, e3) {
              return Math.min(t3, e3);
            }
            function N(t3, e3) {
              return Math.min(Math.max(t3, e3), 1);
            }
            function z(t3, e3) {
              return 0 === t3 ? 0 : 1 === e3 ? 1 : Math.min(1, t3 / (1 - e3));
            }
            function W(t3, e3) {
              return 1 === t3 ? 1 : 0 === e3 ? 0 : 1 - Math.min(1, (1 - t3) / e3);
            }
            function G(t3, e3) {
              return e3 <= 0.5 ? I(t3, 2 * e3) : D(t3, 2 * e3 - 1);
            }
            function H(t3, e3) {
              return e3 <= 0.5 ? t3 - (1 - 2 * e3) * t3 * (1 - t3) : t3 + (2 * e3 - 1) * ((t3 <= 0.25 ? ((16 * t3 - 12) * t3 + 4) * t3 : Math.sqrt(t3)) - t3);
            }
            function q(t3, e3) {
              return Math.abs(t3 - e3);
            }
            function $(t3, e3) {
              return t3 + e3 - 2 * t3 * e3;
            }
            function Y(t3, e3, r2) {
              return Math.min(Math.max(t3 || 0, e3), r2);
            }
            function U(t3) {
              return { r: Y(t3.r, 0, 255), g: Y(t3.g, 0, 255), b: Y(t3.b, 0, 255), a: Y(t3.a, 0, 1) };
            }
            function J(t3) {
              return { r: 255 * t3.r, g: 255 * t3.g, b: 255 * t3.b, a: t3.a };
            }
            function V(t3) {
              return { r: t3.r / 255, g: t3.g / 255, b: t3.b / 255, a: t3.a };
            }
            function X(t3, e3) {
              void 0 === e3 && (e3 = 0);
              var r2 = Math.pow(10, e3);
              return { r: Math.round(t3.r * r2) / r2, g: Math.round(t3.g * r2) / r2, b: Math.round(t3.b * r2) / r2, a: t3.a };
            }
            function K(t3, e3, r2, n2, o2, i2) {
              return (1 - e3 / r2) * n2 + e3 / r2 * Math.round((1 - t3) * o2 + t3 * i2);
            }
            function Q(t3, e3, r2, n2, o2) {
              void 0 === o2 && (o2 = { unitInput: false, unitOutput: false, roundOutput: true }), o2.unitInput && (t3 = J(t3), e3 = J(e3)), t3 = U(t3);
              var i2 = (e3 = U(e3)).a + t3.a - e3.a * t3.a, a2 = r2(t3, e3, n2), u2 = U({ r: K(t3.a, e3.a, i2, t3.r, e3.r, a2.r), g: K(t3.a, e3.a, i2, t3.g, e3.g, a2.g), b: K(t3.a, e3.a, i2, t3.b, e3.b, a2.b), a: i2 });
              return u2 = o2.unitOutput ? V(u2) : o2.roundOutput ? X(u2) : function(t4) {
                return X(t4, 9);
              }(u2), u2;
            }
            function Z(t3, e3, r2) {
              return J(r2(V(t3), V(e3)));
            }
            function tt(t3) {
              return 0.3 * t3.r + 0.59 * t3.g + 0.11 * t3.b;
            }
            function et(t3, e3) {
              var r2 = e3 - tt(t3);
              return function(t4) {
                var e4 = tt(t4), r3 = t4.r, n2 = t4.g, o2 = t4.b, i2 = Math.min(r3, n2, o2), a2 = Math.max(r3, n2, o2);
                function u2(t5) {
                  return e4 + (t5 - e4) * e4 / (e4 - i2);
                }
                function c2(t5) {
                  return e4 + (t5 - e4) * (1 - e4) / (a2 - e4);
                }
                return i2 < 0 && (r3 = u2(r3), n2 = u2(n2), o2 = u2(o2)), a2 > 1 && (r3 = c2(r3), n2 = c2(n2), o2 = c2(o2)), { r: r3, g: n2, b: o2 };
              }({ r: t3.r + r2, g: t3.g + r2, b: t3.b + r2 });
            }
            function rt(t3) {
              return Math.max(t3.r, t3.g, t3.b) - Math.min(t3.r, t3.g, t3.b);
            }
            function nt(t3, e3) {
              var r2 = ["r", "g", "b"].sort(function(e4, r3) {
                return t3[e4] - t3[r3];
              }), n2 = r2[0], o2 = r2[1], i2 = r2[2], a2 = { r: t3.r, g: t3.g, b: t3.b };
              return a2[i2] > a2[n2] ? (a2[o2] = (a2[o2] - a2[n2]) * e3 / (a2[i2] - a2[n2]), a2[i2] = e3) : a2[o2] = a2[i2] = 0, a2[n2] = 0, a2;
            }
            function ot(t3, e3) {
              return et(nt(e3, rt(t3)), tt(t3));
            }
            function it(t3, e3) {
              return et(nt(t3, rt(e3)), tt(t3));
            }
            function at(t3, e3) {
              return et(e3, tt(t3));
            }
            function ut(t3, e3) {
              return et(t3, tt(e3));
            }
            function ct(t3, e3) {
              return Q(t3, e3, R, B);
            }
            function st(t3, e3) {
              return Q(t3, e3, R, I);
            }
            function lt(t3, e3) {
              return Q(t3, e3, R, D);
            }
            function ft(t3, e3) {
              return Q(t3, e3, R, L);
            }
            function pt(t3, e3) {
              return Q(t3, e3, R, F);
            }
            function ht(t3, e3) {
              return Q(t3, e3, R, N);
            }
            function yt(t3, e3) {
              return Q(t3, e3, R, z);
            }
            function dt(t3, e3) {
              return Q(t3, e3, R, W);
            }
            function gt(t3, e3) {
              return Q(t3, e3, R, G);
            }
            function vt(t3, e3) {
              return Q(t3, e3, R, H);
            }
            function mt(t3, e3) {
              return Q(t3, e3, R, q);
            }
            function bt(t3, e3) {
              return Q(t3, e3, R, $);
            }
            function wt(t3, e3) {
              return Q(t3, e3, Z, ot);
            }
            function St(t3, e3) {
              return Q(t3, e3, Z, it);
            }
            function Ot(t3, e3) {
              return Q(t3, e3, Z, at);
            }
            function Mt(t3, e3) {
              return Q(t3, e3, Z, ut);
            }
            var xt, _t = ["cssProperty", "element"], Et = ["space"], jt = ["algorithm"], kt = ["method"], Ct = ["maxDeltaE", "deltaEMethod", "steps", "maxSteps"];
            function At(t3, e3) {
              if (null == t3) return {};
              var r2, n2, o2 = function(t4, e4) {
                if (null == t4) return {};
                var r3 = {};
                for (var n3 in t4) if ({}.hasOwnProperty.call(t4, n3)) {
                  if (-1 !== e4.indexOf(n3)) continue;
                  r3[n3] = t4[n3];
                }
                return r3;
              }(t3, e3);
              if (Object.getOwnPropertySymbols) {
                var i2 = Object.getOwnPropertySymbols(t3);
                for (n2 = 0; n2 < i2.length; n2++) r2 = i2[n2], -1 === e3.indexOf(r2) && {}.propertyIsEnumerable.call(t3, r2) && (o2[r2] = t3[r2]);
              }
              return o2;
            }
            function Pt(t3) {
              return Pt = Object.setPrototypeOf ? Object.getPrototypeOf.bind() : function(t4) {
                return t4.__proto__ || Object.getPrototypeOf(t4);
              }, Pt(t3);
            }
            function Tt(t3) {
              return function(t4) {
                if (Array.isArray(t4)) return Vt(t4);
              }(t3) || function(t4) {
                if ("undefined" != typeof Symbol && null != t4[Symbol.iterator] || null != t4["@@iterator"]) return Array.from(t4);
              }(t3) || Jt(t3) || function() {
                throw new TypeError("Invalid attempt to spread non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
              }();
            }
            function Rt(t3, e3) {
              var r2 = Object.keys(t3);
              if (Object.getOwnPropertySymbols) {
                var n2 = Object.getOwnPropertySymbols(t3);
                e3 && (n2 = n2.filter(function(e4) {
                  return Object.getOwnPropertyDescriptor(t3, e4).enumerable;
                })), r2.push.apply(r2, n2);
              }
              return r2;
            }
            function Bt(t3) {
              for (var e3 = 1; e3 < arguments.length; e3++) {
                var r2 = null != arguments[e3] ? arguments[e3] : {};
                e3 % 2 ? Rt(Object(r2), true).forEach(function(e4) {
                  Gt(t3, e4, r2[e4]);
                }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(t3, Object.getOwnPropertyDescriptors(r2)) : Rt(Object(r2)).forEach(function(e4) {
                  Object.defineProperty(t3, e4, Object.getOwnPropertyDescriptor(r2, e4));
                });
              }
              return t3;
            }
            function It(t3, e3, r2) {
              if (Dt()) return Reflect.construct.apply(null, arguments);
              var n2 = [null];
              n2.push.apply(n2, e3);
              var o2 = new (t3.bind.apply(t3, n2))();
              return r2 && zt(o2, r2.prototype), o2;
            }
            function Dt() {
              try {
                var t3 = !Boolean.prototype.valueOf.call(Reflect.construct(Boolean, [], function() {
                }));
              } catch (t4) {
              }
              return (Dt = function() {
                return !!t3;
              })();
            }
            function Lt(t3, e3) {
              return function(t4) {
                if (Array.isArray(t4)) return t4;
              }(t3) || function(t4, e4) {
                var r2 = null == t4 ? null : "undefined" != typeof Symbol && t4[Symbol.iterator] || t4["@@iterator"];
                if (null != r2) {
                  var n2, o2, i2, a2, u2 = [], c2 = true, s2 = false;
                  try {
                    if (i2 = (r2 = r2.call(t4)).next, 0 === e4) {
                      if (Object(r2) !== r2) return;
                      c2 = false;
                    } else for (; !(c2 = (n2 = i2.call(r2)).done) && (u2.push(n2.value), u2.length !== e4); c2 = true) ;
                  } catch (t5) {
                    s2 = true, o2 = t5;
                  } finally {
                    try {
                      if (!c2 && null != r2.return && (a2 = r2.return(), Object(a2) !== a2)) return;
                    } finally {
                      if (s2) throw o2;
                    }
                  }
                  return u2;
                }
              }(t3, e3) || Jt(t3, e3) || function() {
                throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
              }();
            }
            function Ft() {
              Ft = function(t4, e4) {
                return new r2(t4, void 0, e4);
              };
              var t3 = RegExp.prototype, e3 = /* @__PURE__ */ new WeakMap();
              function r2(t4, n3, o2) {
                var i2 = RegExp(t4, n3);
                return e3.set(i2, o2 || e3.get(t4)), zt(i2, r2.prototype);
              }
              function n2(t4, r3) {
                var n3 = e3.get(r3);
                return Object.keys(n3).reduce(function(e4, r4) {
                  var o2 = n3[r4];
                  if ("number" == typeof o2) e4[r4] = t4[o2];
                  else {
                    for (var i2 = 0; void 0 === t4[o2[i2]] && i2 + 1 < o2.length; ) i2++;
                    e4[r4] = t4[o2[i2]];
                  }
                  return e4;
                }, /* @__PURE__ */ Object.create(null));
              }
              return Nt(r2, RegExp), r2.prototype.exec = function(e4) {
                var r3 = t3.exec.call(this, e4);
                if (r3) {
                  r3.groups = n2(r3, this);
                  var o2 = r3.indices;
                  o2 && (o2.groups = n2(o2, this));
                }
                return r3;
              }, r2.prototype[Symbol.replace] = function(r3, o2) {
                if ("string" == typeof o2) {
                  var i2 = e3.get(this);
                  return t3[Symbol.replace].call(this, r3, o2.replace(/\$<([^>]+)(>|$)/g, function(t4, e4, r4) {
                    if ("" === r4) return t4;
                    var n3 = i2[e4];
                    return Array.isArray(n3) ? "$" + n3.join("$") : "number" == typeof n3 ? "$" + n3 : "";
                  }));
                }
                if ("function" == typeof o2) {
                  var a2 = this;
                  return t3[Symbol.replace].call(this, r3, function() {
                    var t4 = arguments;
                    return "object" != Wt(t4[t4.length - 1]) && (t4 = [].slice.call(t4)).push(n2(t4, a2)), o2.apply(this, t4);
                  });
                }
                return t3[Symbol.replace].call(this, r3, o2);
              }, Ft.apply(this, arguments);
            }
            function Nt(t3, e3) {
              if ("function" != typeof e3 && null !== e3) throw new TypeError("Super expression must either be null or a function");
              t3.prototype = Object.create(e3 && e3.prototype, { constructor: { value: t3, writable: true, configurable: true } }), Object.defineProperty(t3, "prototype", { writable: false }), e3 && zt(t3, e3);
            }
            function zt(t3, e3) {
              return zt = Object.setPrototypeOf ? Object.setPrototypeOf.bind() : function(t4, e4) {
                return t4.__proto__ = e4, t4;
              }, zt(t3, e3);
            }
            function Wt(t3) {
              return Wt = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, Wt(t3);
            }
            function Gt(t3, e3, r2) {
              return (e3 = Yt(e3)) in t3 ? Object.defineProperty(t3, e3, { value: r2, enumerable: true, configurable: true, writable: true }) : t3[e3] = r2, t3;
            }
            function Ht(t3, e3) {
              if (!(t3 instanceof e3)) throw new TypeError("Cannot call a class as a function");
            }
            function qt(t3, e3) {
              for (var r2 = 0; r2 < e3.length; r2++) {
                var n2 = e3[r2];
                n2.enumerable = n2.enumerable || false, n2.configurable = true, "value" in n2 && (n2.writable = true), Object.defineProperty(t3, Yt(n2.key), n2);
              }
            }
            function $t(t3, e3, r2) {
              return e3 && qt(t3.prototype, e3), r2 && qt(t3, r2), Object.defineProperty(t3, "prototype", { writable: false }), t3;
            }
            function Yt(t3) {
              var e3 = function(t4) {
                if ("object" != Wt(t4) || !t4) return t4;
                var e4 = t4[Symbol.toPrimitive];
                if (void 0 !== e4) {
                  var r2 = e4.call(t4, "string");
                  if ("object" != Wt(r2)) return r2;
                  throw new TypeError("@@toPrimitive must return a primitive value.");
                }
                return String(t4);
              }(t3);
              return "symbol" == Wt(e3) ? e3 : e3 + "";
            }
            function Ut(t3, e3) {
              var r2 = "undefined" != typeof Symbol && t3[Symbol.iterator] || t3["@@iterator"];
              if (!r2) {
                if (Array.isArray(t3) || (r2 = Jt(t3)) || e3 && t3 && "number" == typeof t3.length) {
                  r2 && (t3 = r2);
                  var n2 = 0, o2 = function() {
                  };
                  return { s: o2, n: function() {
                    return n2 >= t3.length ? { done: true } : { done: false, value: t3[n2++] };
                  }, e: function(t4) {
                    throw t4;
                  }, f: o2 };
                }
                throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
              }
              var i2, a2 = true, u2 = false;
              return { s: function() {
                r2 = r2.call(t3);
              }, n: function() {
                var t4 = r2.next();
                return a2 = t4.done, t4;
              }, e: function(t4) {
                u2 = true, i2 = t4;
              }, f: function() {
                try {
                  a2 || null == r2.return || r2.return();
                } finally {
                  if (u2) throw i2;
                }
              } };
            }
            function Jt(t3, e3) {
              if (t3) {
                if ("string" == typeof t3) return Vt(t3, e3);
                var r2 = {}.toString.call(t3).slice(8, -1);
                return "Object" === r2 && t3.constructor && (r2 = t3.constructor.name), "Map" === r2 || "Set" === r2 ? Array.from(t3) : "Arguments" === r2 || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(r2) ? Vt(t3, e3) : void 0;
              }
            }
            function Vt(t3, e3) {
              (null == e3 || e3 > t3.length) && (e3 = t3.length);
              for (var r2 = 0, n2 = Array(e3); r2 < e3; r2++) n2[r2] = t3[r2];
              return n2;
            }
            function Xt(t3, e3) {
              var r2, n2, o2 = t3.length, i2 = false, a2 = false;
              Array.isArray(t3[0]) ? r2 = t3 : (o2 = (r2 = [t3]).length, i2 = true), Array.isArray(e3[0]) ? n2 = e3 : (n2 = e3.length > 0 ? e3.map(function(t4) {
                return [t4];
              }) : [[]], a2 = true);
              var u2 = n2[0].length, c2 = n2[0].map(function(t4, e4) {
                return n2.map(function(t5) {
                  return t5[e4];
                });
              }), s2 = r2.map(function(t4) {
                return c2.map(function(e4) {
                  var r3 = 0;
                  if (!Array.isArray(t4)) {
                    var n3, o3 = Ut(e4);
                    try {
                      for (o3.s(); !(n3 = o3.n()).done; ) {
                        var i3 = n3.value;
                        r3 += t4 * i3;
                      }
                    } catch (t5) {
                      o3.e(t5);
                    } finally {
                      o3.f();
                    }
                    return r3;
                  }
                  for (var a3 = 0; a3 < t4.length; a3++) r3 += t4[a3] * (e4[a3] || 0);
                  return r3;
                });
              });
              return 1 === o2 && i2 && (s2 = s2[0]), 1 === u2 && a2 ? 1 === o2 && i2 ? s2[0] : s2.map(function(t4) {
                return t4[0];
              }) : s2;
            }
            function Kt(t3, e3) {
              return t3[0] * e3[0] + t3[1] * e3[1] + t3[2] * e3[2];
            }
            function Qt(t3, e3) {
              var r2 = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : [0, 0, 0], n2 = Kt(t3, e3[0]), o2 = Kt(t3, e3[1]), i2 = Kt(t3, e3[2]);
              return r2[0] = n2, r2[1] = o2, r2[2] = i2, r2;
            }
            function Zt(t3) {
              return "string" === te(t3);
            }
            function te(t3) {
              return (Object.prototype.toString.call(t3).match(/^\[object\s+(.*?)\]$/)[1] || "").toLowerCase();
            }
            function ee(t3, e3) {
              var r2 = e3.precision, n2 = void 0 === r2 ? 16 : r2, o2 = e3.unit;
              return re(t3) ? "none" : (t3 = +oe(t3, n2)) + (null != o2 ? o2 : "");
            }
            function re(t3) {
              return null === t3;
            }
            function ne(t3) {
              return re(t3) ? 0 : t3;
            }
            function oe(t3, e3) {
              if (0 === t3) return 0;
              var r2 = ~~t3, n2 = 0;
              r2 && e3 && (n2 = 1 + ~~Math.log10(Math.abs(r2)));
              var o2 = Math.pow(10, e3 - n2);
              return Math.floor(t3 * o2 + 0.5) / o2;
            }
            function ie(t3, e3, r2) {
              return isNaN(t3) ? e3 : isNaN(e3) ? t3 : t3 + (e3 - t3) * r2;
            }
            function ae(t3, e3, r2) {
              return (r2 - t3) / (e3 - t3);
            }
            function ue(t3, e3, r2) {
              return !t3 || !e3 || t3 === e3 || t3[0] === e3[0] && t3[1] === e3[1] || isNaN(r2) || null === r2 ? r2 : ie(e3[0], e3[1], ae(t3[0], t3[1], r2));
            }
            function ce(t3, e3, r2) {
              return Math.max(Math.min(r2, e3), t3);
            }
            function se(t3, e3) {
              return Math.sign(t3) === Math.sign(e3) ? t3 : -t3;
            }
            function le(t3, e3) {
              return se(Math.pow(Math.abs(t3), e3), t3);
            }
            function fe(t3, e3) {
              return 0 === e3 ? 0 : t3 / e3;
            }
            function pe(t3, e3) {
              for (var r2 = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : 0, n2 = arguments.length > 3 && void 0 !== arguments[3] ? arguments[3] : t3.length; r2 < n2; ) {
                var o2 = r2 + n2 >> 1;
                t3[o2] < e3 ? r2 = o2 + 1 : n2 = o2;
              }
              return r2;
            }
            function he(t3, e3) {
              if (t3 instanceof e3) return true;
              for (var r2 = e3.name; t3; ) {
                var n2, o2 = Object.getPrototypeOf(t3), i2 = null == o2 || null === (n2 = o2.constructor) || void 0 === n2 ? void 0 : n2.name;
                if (i2 === r2) return true;
                if (!i2 || "Object" === i2) return false;
                t3 = o2;
              }
              return false;
            }
            var ye = Object.freeze({ __proto__: null, bisectLeft: pe, clamp: ce, copySign: se, interpolate: ie, interpolateInv: ae, isInstance: he, isNone: re, isString: Zt, mapRange: ue, multiplyMatrices: Xt, multiply_v3_m3x3: Qt, serializeNumber: ee, skipNone: ne, spow: le, toPrecision: oe, type: te, zdiv: fe }), de = function() {
              return $t(function t3() {
                Ht(this, t3);
              }, [{ key: "add", value: function(t3, e3, r2) {
                if ("string" == typeof arguments[0]) (Array.isArray(t3) ? t3 : [t3]).forEach(function(t4) {
                  this[t4] = this[t4] || [], e3 && this[t4][r2 ? "unshift" : "push"](e3);
                }, this);
                else for (var t3 in arguments[0]) this.add(t3, arguments[0][t3], arguments[1]);
              } }, { key: "run", value: function(t3, e3) {
                this[t3] = this[t3] || [], this[t3].forEach(function(t4) {
                  t4.call(e3 && e3.context ? e3.context : e3, e3);
                });
              } }]);
            }(), ge = new de(), ve = { gamut_mapping: "css", precision: 5, deltaE: "76", verbose: "test" !== (null === globalThis || void 0 === globalThis || null === (xt = globalThis.process) || void 0 === xt || null === (xt = xt.env) || void 0 === xt || null === (xt = xt.NODE_ENV) || void 0 === xt ? void 0 : xt.toLowerCase()), warn: function(t3) {
              var e3, r2;
              this.verbose && (null === globalThis || void 0 === globalThis || null === (e3 = globalThis.console) || void 0 === e3 || null === (r2 = e3.warn) || void 0 === r2 || r2.call(e3, t3));
            } }, me = function() {
              return $t(function t3(e3, r2) {
                var n2;
                if (Ht(this, t3), Gt(this, "type", void 0), Gt(this, "coordMeta", void 0), Gt(this, "coordRange", void 0), Gt(this, "range", void 0), "object" === Wt(e3) && (this.coordMeta = e3), r2 && (this.coordMeta = r2, this.coordRange = null !== (n2 = r2.range) && void 0 !== n2 ? n2 : r2.refRange), "string" == typeof e3) {
                  var o2 = e3.trim().match(Ft(/^(<[a-z]+>)(\[(-?[.\d]+),\s*(-?[.\d]+)\])?$/, { type: 1, min: 3, max: 4 }));
                  if (!o2) throw new TypeError("Cannot parse ".concat(e3, " as a type definition."));
                  this.type = o2.groups.type;
                  var i2 = o2.groups, a2 = i2.min, u2 = i2.max;
                  (a2 || u2) && (this.range = [+a2, +u2]);
                }
              }, [{ key: "computedRange", get: function() {
                return this.range ? this.range : "<percentage>" === this.type ? this.percentageRange() : "<angle>" === this.type ? [0, 360] : null;
              } }, { key: "unit", get: function() {
                return "<percentage>" === this.type ? "%" : "<angle>" === this.type ? "deg" : "";
              } }, { key: "resolve", value: function(t3) {
                if ("<angle>" === this.type) return t3;
                var e3 = this.computedRange, r2 = this.coordRange;
                return "<percentage>" === this.type && (null != r2 || (r2 = this.percentageRange())), ue(e3, r2, t3);
              } }, { key: "serialize", value: function(t3, e3) {
                var r2 = "<percentage>" === this.type ? this.percentageRange(100) : this.computedRange, n2 = this.unit;
                return ee(t3 = ue(this.coordRange, r2, t3), { unit: n2, precision: e3 });
              } }, { key: "toString", value: function() {
                var t3 = this.type;
                if (this.range) {
                  var e3 = Lt(this.range, 2), r2 = e3[0], n2 = void 0 === r2 ? "" : r2, o2 = e3[1], i2 = void 0 === o2 ? "" : o2;
                  t3 += "[".concat(n2, ",").concat(i2, "]");
                }
                return t3;
              } }, { key: "percentageRange", value: function() {
                var t3, e3 = arguments.length > 0 && void 0 !== arguments[0] ? arguments[0] : 1;
                return [(t3 = this.coordMeta && this.coordMeta.range || this.coordRange && this.coordRange[0] >= 0 ? [0, 1] : [-1, 1])[0] * e3, t3[1] * e3];
              } }], [{ key: "get", value: function(t3, e3) {
                return he(t3, this) ? t3 : new this(t3, e3);
              } }]);
            }(), be = Symbol("instance"), we = function() {
              function t3(e3) {
                var r2 = this, n2 = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : e3.space;
                Ht(this, t3), Gt(this, "type", void 0), Gt(this, "name", void 0), Gt(this, "spaceCoords", void 0), Gt(this, "coords", void 0), Gt(this, "id", void 0), Gt(this, "alpha", void 0), e3[be] = this, this.type = "function", this.name = "color", Object.assign(this, e3), this.space = n2, "custom" !== this.type && (this.spaceCoords = Object.values(n2.coords), this.coords || (this.coords = this.spaceCoords.map(function(t4) {
                  var e4 = ["<number>", "<percentage>"];
                  return "angle" === t4.type && e4.push("<angle>"), e4;
                })), this.coords = this.coords.map(function(t4, e4) {
                  var n3 = r2.spaceCoords[e4];
                  return "string" == typeof t4 && (t4 = t4.trim().split(/\s*\|\s*/)), t4.map(function(t5) {
                    return me.get(t5, n3);
                  });
                }));
              }
              return $t(t3, [{ key: "serializeCoords", value: function(t4, e3, r2) {
                var n2 = this;
                return r2 = t4.map(function(t5, e4) {
                  var o2, i2;
                  return me.get(null !== (o2 = null === (i2 = r2) || void 0 === i2 ? void 0 : i2[e4]) && void 0 !== o2 ? o2 : n2.coords[e4][0], n2.spaceCoords[e4]);
                }), t4.map(function(t5, n3) {
                  return r2[n3].serialize(t5, e3);
                });
              } }, { key: "coerceCoords", value: function(t4, e3) {
                var r2 = this;
                return Object.entries(this.space.coords).map(function(n2, o2) {
                  var i2 = Lt(n2, 2), a2 = i2[0], u2 = i2[1], c2 = t4[o2];
                  if (re(c2) || isNaN(c2)) return c2;
                  var s2 = e3[o2], l2 = r2.coords[o2].find(function(t5) {
                    return t5.type == s2;
                  });
                  if (!l2) {
                    var f2, p2, h2 = u2.name || a2;
                    throw new TypeError("".concat(null !== (f2 = null != s2 ? s2 : null === (p2 = c2) || void 0 === p2 ? void 0 : p2.raw) && void 0 !== f2 ? f2 : c2, " not allowed for ").concat(h2, " in ").concat(r2.name, "()"));
                  }
                  return c2 = l2.resolve(c2), l2.range && (e3[o2] = l2.toString()), c2;
                });
              } }, { key: "canSerialize", value: function() {
                return "function" === this.type || this.serialize;
              } }, { key: "parse", value: function(t4) {
                return null;
              } }], [{ key: "get", value: function(e3) {
                if (!e3 || he(e3, this)) return e3;
                if (e3[be]) return e3[be];
                for (var r2 = arguments.length, n2 = new Array(r2 > 1 ? r2 - 1 : 0), o2 = 1; o2 < r2; o2++) n2[o2 - 1] = arguments[o2];
                return It(t3, [e3].concat(n2));
              } }]);
            }(), Se = { D50: [0.3457 / 0.3585, 1, 0.2958 / 0.3585], D65: [0.3127 / 0.329, 1, 0.3583 / 0.329] };
            function Oe(t3) {
              return Array.isArray(t3) ? t3 : Se[t3];
            }
            function Me(t3, e3, r2) {
              var n2 = arguments.length > 3 && void 0 !== arguments[3] ? arguments[3] : {};
              if (t3 = Oe(t3), e3 = Oe(e3), !t3 || !e3) throw new TypeError("Missing white point to convert ".concat(t3 ? "" : "from").concat(t3 || e3 ? "" : "/").concat(e3 ? "" : "to"));
              if (t3 === e3) return r2;
              var o2 = { W1: t3, W2: e3, XYZ: r2, options: n2 };
              if (ge.run("chromatic-adaptation-start", o2), o2.M || (o2.W1 === Se.D65 && o2.W2 === Se.D50 ? o2.M = [[1.0479297925449969, 0.022946870601609652, -0.05019226628920524], [0.02962780877005599, 0.9904344267538799, -0.017073799063418826], [-0.009243040646204504, 0.015055191490298152, 0.7518742814281371]] : o2.W1 === Se.D50 && o2.W2 === Se.D65 && (o2.M = [[0.955473421488075, -0.02309845494876471, 0.06325924320057072], [-0.0283697093338637, 1.0099953980813041, 0.021041441191917323], [0.012314014864481998, -0.020507649298898964, 1.330365926242124]])), ge.run("chromatic-adaptation-end", o2), o2.M) return Qt(o2.XYZ, o2.M);
              throw new TypeError("Only Bradford CAT with white points D50 and D65 supported for now.");
            }
            function xe(t3, e3) {
              var r2, n2, o2, i2 = { str: null === (r2 = String(t3)) || void 0 === r2 ? void 0 : r2.trim(), options: e3 };
              if (ge.run("parse-start", i2), i2.color) return i2.color;
              i2.parsed = function(t4) {
                if (t4) {
                  var e4 = (t4 = t4.trim()).match(Ee.function);
                  if (e4) {
                    var r3 = [], n3 = [], o3 = false, i3 = e4[1].toLowerCase(), a3 = e4[2].replace(Ee.singleArgument, function(t5, e5) {
                      var a4 = function(t6) {
                        var e6, r4 = {}, n4 = null === (e6 = t6.match(Ee.unitValue)) || void 0 === e6 ? void 0 : e6[0], o4 = r4.raw = t6;
                        return n4 ? (r4.type = "%" === n4 ? "<percentage>" : "<angle>", r4.unit = n4, r4.unitless = Number(o4.slice(0, -n4.length)), o4 = r4.unitless * _e[n4]) : Ee.number.test(o4) ? (o4 = Number(o4), r4.type = "<number>") : "none" === o4 ? o4 = null : "NaN" === o4 || "calc(NaN)" === o4 ? (o4 = NaN, r4.type = "<number>") : r4.type = "<ident>", { value: o4, meta: r4 };
                      }(e5), u3 = a4.value, c3 = a4.meta;
                      return (t5.startsWith("/") || "color" !== i3 && 3 === r3.length) && (o3 = true), r3.push(u3), n3.push(c3), "";
                    });
                    return { name: i3, args: r3, argMeta: n3, lastAlpha: o3, commas: a3.includes(","), rawName: e4[1], rawArgs: e4[2] };
                  }
                }
              }(i2.str);
              var a2 = i2.options ? null !== (n2 = i2.options.parseMeta) && void 0 !== n2 ? n2 : i2.options.meta : null;
              if (i2.parsed) {
                var u2, c2, s2 = i2.parsed.name, l2 = i2.parsed.args, f2 = l2.map(function(t4, e4) {
                  var r3;
                  return null === (r3 = i2.parsed.argMeta[e4]) || void 0 === r3 ? void 0 : r3.type;
                });
                if ("color" === s2) {
                  var p2 = l2.shift();
                  f2.shift();
                  var h2 = p2.startsWith("--") ? p2.substring(2) : "--".concat(p2), y2 = [p2, h2];
                  if (!(u2 = ke.findFormat({ name: s2, id: y2, type: "function" }))) {
                    var d2, g2 = p2 in ke.registry ? p2 : h2;
                    if (g2 in ke.registry) {
                      var v2, m2 = null === (v2 = ke.registry[g2].formats) || void 0 === v2 || null === (v2 = v2.color) || void 0 === v2 ? void 0 : v2.id;
                      if (m2) {
                        var b2 = t3.replace("color(" + p2, "color(" + m2);
                        d2 = "Did you mean ".concat(b2, "?");
                      }
                    }
                    throw new TypeError("Cannot parse ".concat(i2.str, ". ") + (null != d2 ? d2 : "Missing a plugin?"));
                  }
                  c2 = u2.space, u2.id.startsWith("--") && !p2.startsWith("--") && ve.warn("".concat(c2.name, " is a non-standard space and not currently supported in the CSS spec. ") + "Use prefixed color(".concat(u2.id, ") instead of color(").concat(p2, ").")), p2.startsWith("--") && !u2.id.startsWith("--") && ve.warn("".concat(c2.name, " is a standard space and supported in the CSS spec. ") + "Use color(".concat(u2.id, ") instead of prefixed color(").concat(p2, ")."));
                } else c2 = (u2 = ke.findFormat({ name: s2, type: "function" })).space;
                a2 && Object.assign(a2, { format: u2, formatId: u2.name, types: f2, commas: i2.parsed.commas });
                var w2 = 1;
                i2.parsed.lastAlpha && (w2 = i2.parsed.args.pop(), a2 && (a2.alphaType = f2.pop()));
                var S2 = u2.coords.length;
                if (l2.length !== S2) throw new TypeError("Expected ".concat(S2, " coordinates for ").concat(c2.id, " in ").concat(i2.str, "), got ").concat(l2.length));
                l2 = u2.coerceCoords(l2, f2), o2 = { spaceId: c2.id, coords: l2, alpha: w2 };
              } else {
                var O2, M2 = Ut(ke.all);
                try {
                  t: for (M2.s(); !(O2 = M2.n()).done; ) {
                    var x2 = O2.value;
                    for (var _2 in x2.formats) {
                      var E2 = x2.formats[_2];
                      if ("custom" === E2.type && (!E2.test || E2.test(i2.str))) {
                        var j2 = x2.getFormat(E2), k2 = j2.parse(i2.str);
                        if (k2) {
                          a2 && Object.assign(a2, { format: j2, formatId: _2 }), o2 = k2;
                          break t;
                        }
                      }
                    }
                  }
                } catch (t4) {
                  M2.e(t4);
                } finally {
                  M2.f();
                }
              }
              if (!o2) throw new TypeError("Could not parse ".concat(t3, " as a color. Missing a plugin?"));
              return o2.alpha = re(o2.alpha) ? o2.alpha : void 0 === o2.alpha ? 1 : ce(0, o2.alpha, 1), o2;
            }
            var _e = { "%": 0.01, deg: 1, grad: 0.9, rad: 180 / Math.PI, turn: 360 }, Ee = { function: /^([a-z]+)\(((?:calc\(NaN\)|.)+?)\)$/i, number: /^([-+]?(?:[0-9]*\.)?[0-9]+(e[-+]?[0-9]+)?)$/i, unitValue: RegExp("(".concat(Object.keys(_e).join("|"), ")$")), singleArgument: /\/?\s*(none|NaN|calc\(NaN\)|[-+\w.]+(?:%|deg|g?rad|turn)?)/g };
            function je(t3, e3) {
              if (Array.isArray(t3)) return t3.map(function(t4) {
                return je(t4, e3);
              });
              if (!t3) throw new TypeError("Empty color reference");
              Zt(t3) && (t3 = xe(t3, e3));
              var r2 = t3.space || t3.spaceId;
              return "string" == typeof r2 && (t3.space = ke.get(r2)), void 0 === t3.alpha && (t3.alpha = 1), t3;
            }
            var ke = function() {
              function t3(e3) {
                var r2, n2, o2, i2, a2;
                Ht(this, t3), this.id = e3.id, this.name = e3.name, this.base = e3.base ? t3.get(e3.base) : null, this.aliases = e3.aliases, this.base && (this.fromBase = e3.fromBase, this.toBase = e3.toBase);
                var u2 = null !== (r2 = e3.coords) && void 0 !== r2 ? r2 : this.base.coords;
                for (var c2 in u2) "name" in u2[c2] || (u2[c2].name = c2);
                this.coords = u2;
                var s2, l2 = null !== (n2 = null !== (o2 = e3.white) && void 0 !== o2 ? o2 : this.base.white) && void 0 !== n2 ? n2 : "D65";
                for (var f2 in this.white = Oe(l2), this.formats = null !== (i2 = e3.formats) && void 0 !== i2 ? i2 : {}, this.formats) {
                  var p2 = this.formats[f2];
                  p2.type || (p2.type = "function"), p2.name || (p2.name = f2);
                }
                null !== (a2 = this.formats.color) && void 0 !== a2 && a2.id || (this.formats.color = Bt(Bt({}, null !== (s2 = this.formats.color) && void 0 !== s2 ? s2 : {}), {}, { id: e3.cssId || this.id })), e3.gamutSpace ? this.gamutSpace = "self" === e3.gamutSpace ? this : t3.get(e3.gamutSpace) : this.isPolar ? this.gamutSpace = this.base : this.gamutSpace = this, this.gamutSpace.isUnbounded && (this.inGamut = function(t4, e4) {
                  return true;
                }), this.referred = e3.referred, Object.defineProperty(this, "path", { value: Ce(this).reverse(), writable: false, enumerable: true, configurable: true }), ge.run("colorspace-init-end", this);
              }
              return $t(t3, [{ key: "inGamut", value: function(t4) {
                var e3 = (arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : {}).epsilon, r2 = void 0 === e3 ? 75e-6 : e3;
                if (!this.equals(this.gamutSpace)) return t4 = this.to(this.gamutSpace, t4), this.gamutSpace.inGamut(t4, { epsilon: r2 });
                var n2 = Object.values(this.coords);
                return t4.every(function(t5, e4) {
                  var o2 = n2[e4];
                  if ("angle" !== o2.type && o2.range) {
                    if (re(t5)) return true;
                    var i2 = Lt(o2.range, 2), a2 = i2[0], u2 = i2[1];
                    return (void 0 === a2 || t5 >= a2 - r2) && (void 0 === u2 || t5 <= u2 + r2);
                  }
                  return true;
                });
              } }, { key: "isUnbounded", get: function() {
                return Object.values(this.coords).every(function(t4) {
                  return !("range" in t4);
                });
              } }, { key: "cssId", get: function() {
                var t4;
                return (null === (t4 = this.formats) || void 0 === t4 || null === (t4 = t4.color) || void 0 === t4 ? void 0 : t4.id) || this.id;
              } }, { key: "isPolar", get: function() {
                for (var t4 in this.coords) if ("angle" === this.coords[t4].type) return true;
                return false;
              } }, { key: "getFormat", value: function(t4) {
                if (!t4) return null;
                "default" === t4 ? t4 = Object.values(this.formats)[0] : "string" == typeof t4 && (t4 = this.formats[t4]);
                var e3 = we.get(t4, this);
                return e3 !== t4 && t4.name in this.formats && (this.formats[t4.name] = e3), e3;
              } }, { key: "equals", value: function(t4) {
                return !!t4 && (this === t4 || this.id === t4 || this.id === t4.id);
              } }, { key: "to", value: function(e3, r2) {
                if (1 === arguments.length) {
                  var n2 = je(e3), o2 = [n2.space, n2.coords];
                  e3 = o2[0], r2 = o2[1];
                }
                if (e3 = t3.get(e3), this.equals(e3)) return r2;
                r2 = r2.map(function(t4) {
                  return re(t4) ? 0 : t4;
                });
                for (var i2, a2, u2 = this.path, c2 = e3.path, s2 = 0; s2 < u2.length && u2[s2].equals(c2[s2]); s2++) i2 = u2[s2], a2 = s2;
                if (!i2) throw new Error("Cannot convert between color spaces ".concat(this, " and ").concat(e3, ": no connection space was found"));
                for (var l2 = u2.length - 1; l2 > a2; l2--) r2 = u2[l2].toBase(r2);
                for (var f2 = a2 + 1; f2 < c2.length; f2++) r2 = c2[f2].fromBase(r2);
                return r2;
              } }, { key: "from", value: function(e3, r2) {
                if (1 === arguments.length) {
                  var n2 = je(e3), o2 = [n2.space, n2.coords];
                  e3 = o2[0], r2 = o2[1];
                }
                return (e3 = t3.get(e3)).to(this, r2);
              } }, { key: "toString", value: function() {
                return "".concat(this.name, " (").concat(this.id, ")");
              } }, { key: "getMinCoords", value: function() {
                var t4 = [];
                for (var e3 in this.coords) {
                  var r2, n2 = this.coords[e3], o2 = n2.range || n2.refRange;
                  t4.push(null !== (r2 = null == o2 ? void 0 : o2.min) && void 0 !== r2 ? r2 : 0);
                }
                return t4;
              } }], [{ key: "all", get: function() {
                return Tt(new Set(Object.values(t3.registry)));
              } }, { key: "register", value: function(t4, e3) {
                if (1 === arguments.length && (t4 = (e3 = arguments[0]).id), e3 = this.get(e3), this.registry[t4] && this.registry[t4] !== e3) throw new Error("Duplicate color space registration: '".concat(t4, "'"));
                if (this.registry[t4] = e3, 1 === arguments.length && e3.aliases) {
                  var r2, n2 = Ut(e3.aliases);
                  try {
                    for (n2.s(); !(r2 = n2.n()).done; ) {
                      var o2 = r2.value;
                      this.register(o2, e3);
                    }
                  } catch (t5) {
                    n2.e(t5);
                  } finally {
                    n2.f();
                  }
                }
                return e3;
              } }, { key: "get", value: function(e3) {
                if (!e3 || he(e3, this)) return e3;
                if ("string" === te(e3)) {
                  var r2 = t3.registry[e3.toLowerCase()];
                  if (!r2) throw new TypeError('No color space found with id = "'.concat(e3, '"'));
                  return r2;
                }
                for (var n2 = arguments.length, o2 = new Array(n2 > 1 ? n2 - 1 : 0), i2 = 1; i2 < n2; i2++) o2[i2 - 1] = arguments[i2];
                if (o2.length) return t3.get.apply(t3, o2);
                throw new TypeError("".concat(e3, " is not a valid color space"));
              } }, { key: "findFormat", value: function(e3) {
                var r2 = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : t3.all;
                if (!e3) return null;
                "string" == typeof e3 && (e3 = { name: e3 });
                var n2, o2 = Ut(r2);
                try {
                  for (o2.s(); !(n2 = o2.n()).done; ) for (var i2, a2 = n2.value, u2 = function() {
                    var t4, r3, n3 = Lt(s2[c2], 2), o3 = n3[0], i3 = n3[1];
                    null !== (t4 = i3.name) && void 0 !== t4 || (i3.name = o3), null !== (r3 = i3.type) && void 0 !== r3 || (i3.type = "function");
                    var u3 = !(e3.name && i3.name !== e3.name || e3.type && i3.type !== e3.type);
                    if (e3.id) {
                      var l2 = i3.ids || [i3.id], f2 = Array.isArray(e3.id) ? e3.id : [e3.id];
                      u3 && (u3 = f2.some(function(t5) {
                        return l2.includes(t5);
                      }));
                    }
                    if (u3) {
                      var p2 = we.get(i3, a2);
                      return p2 !== i3 && (a2.formats[i3.name] = p2), { v: p2 };
                    }
                  }, c2 = 0, s2 = Object.entries(a2.formats); c2 < s2.length; c2++) if (i2 = u2()) return i2.v;
                } catch (t4) {
                  o2.e(t4);
                } finally {
                  o2.f();
                }
                return null;
              } }, { key: "resolveCoord", value: function(e3, r2) {
                var n2, o2, i2 = te(e3);
                if ("string" === i2) if (e3.includes(".")) {
                  var a2 = Lt(e3.split("."), 2);
                  n2 = a2[0], o2 = a2[1];
                } else n2 = void 0, o2 = e3;
                else if (Array.isArray(e3)) {
                  var u2 = Lt(e3, 2);
                  n2 = u2[0], o2 = u2[1];
                } else n2 = e3.space, o2 = e3.coordId;
                if ((n2 = t3.get(n2)) || (n2 = r2), !n2) throw new TypeError("Cannot resolve coordinate reference ".concat(e3, ": No color space specified and relative references are not allowed here"));
                if ("number" === (i2 = te(o2)) || "string" === i2 && o2 >= 0) {
                  var c2 = Object.entries(n2.coords)[o2];
                  if (c2) return Bt({ space: n2, id: c2[0], index: o2 }, c2[1]);
                }
                n2 = t3.get(n2);
                var s2 = o2.toLowerCase(), l2 = 0;
                for (var f2 in n2.coords) {
                  var p2, h2 = n2.coords[f2];
                  if (f2.toLowerCase() === s2 || (null === (p2 = h2.name) || void 0 === p2 ? void 0 : p2.toLowerCase()) === s2) return Bt({ space: n2, id: f2, index: l2 }, h2);
                  l2++;
                }
                throw new TypeError('No "'.concat(o2, '" coordinate found in ').concat(n2.name, ". Its coordinates are: ").concat(Object.keys(n2.coords).join(", ")));
              } }]);
            }();
            function Ce(t3) {
              for (var e3 = [t3], r2 = t3; r2 = r2.base; ) e3.push(r2);
              return e3;
            }
            Gt(ke, "registry", {}), Gt(ke, "DEFAULT_FORMAT", { type: "functions", name: "color" });
            var Ae = new ke({ id: "xyz-d65", name: "XYZ D65", coords: { x: { refRange: [0, 1], name: "X" }, y: { refRange: [0, 1], name: "Y" }, z: { refRange: [0, 1], name: "Z" } }, white: "D65", formats: { color: { ids: ["xyz-d65", "xyz"] } }, aliases: ["xyz"] }), Pe = function(t3) {
              function e3(t4) {
                var r2, n2, o2, i2;
                return Ht(this, e3), t4.coords || (t4.coords = { r: { range: [0, 1], name: "Red" }, g: { range: [0, 1], name: "Green" }, b: { range: [0, 1], name: "Blue" } }), t4.base || (t4.base = Ae), t4.toXYZ_M && t4.fromXYZ_M && (null !== (o2 = t4.toBase) && void 0 !== o2 || (t4.toBase = function(e4) {
                  var r3 = Qt(e4, t4.toXYZ_M);
                  return n2.white !== n2.base.white && (r3 = Me(n2.white, n2.base.white, r3)), r3;
                }), null !== (i2 = t4.fromBase) && void 0 !== i2 || (t4.fromBase = function(e4) {
                  return Qt(e4 = Me(n2.base.white, n2.white, e4), t4.fromXYZ_M);
                })), null !== (r2 = t4.referred) && void 0 !== r2 || (t4.referred = "display"), n2 = function(t5, e4, r3) {
                  return e4 = Pt(e4), function(t6, e5) {
                    if (e5 && ("object" == Wt(e5) || "function" == typeof e5)) return e5;
                    if (void 0 !== e5) throw new TypeError("Derived constructors may only return object or undefined");
                    return function(t7) {
                      if (void 0 === t7) throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
                      return t7;
                    }(t6);
                  }(t5, Dt() ? Reflect.construct(e4, r3 || [], Pt(t5).constructor) : e4.apply(t5, r3));
                }(this, e3, [t4]);
              }
              return Nt(e3, t3), $t(e3);
            }(ke);
            function Te(t3) {
              var e3 = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : {};
              if (Array.isArray(t3)) return t3.map(function(t4) {
                return Te(t4, e3);
              });
              var r2 = e3.cssProperty, n2 = void 0 === r2 ? "background-color" : r2, o2 = e3.element, i2 = At(e3, _t), a2 = null;
              try {
                return je(t3, i2);
              } catch (t4) {
                a2 = t4;
              }
              var u2 = globalThis.CSS, c2 = globalThis.getComputedStyle;
              if (Zt(t3) && o2 && u2 && c2 && u2.supports(n2, t3)) {
                var s2 = o2.style[n2];
                t3 !== s2 && (o2.style[n2] = t3);
                var l2 = c2(o2).getPropertyValue(n2);
                if (t3 !== s2 && (o2.style[n2] = s2), l2 !== t3) try {
                  return je(l2, i2);
                } catch (t4) {
                  a2 = t4;
                }
                else a2 = { message: "Color value is a valid CSS color, but it could not be resolved :(" };
              }
              return e3.errorMeta && (e3.errorMeta.error = a2), null;
            }
            function Re(t3, e3) {
              t3 = je(t3);
              var r2, n2 = ke.get(e3, null == e3 ? void 0 : e3.space), o2 = null == e3 ? void 0 : e3.precision;
              return r2 = !n2 || t3.space.equals(n2) ? t3.coords.slice() : n2.from(t3), void 0 === o2 ? r2 : r2.map(function(t4) {
                return oe(t4, o2);
              });
            }
            function Be(t3, e3) {
              var r2;
              if (t3 = je(t3), "alpha" === e3) return null !== (r2 = t3.alpha) && void 0 !== r2 ? r2 : 1;
              var n2 = ke.resolveCoord(e3, t3.space), o2 = n2.space, i2 = n2.index;
              return Re(t3, o2)[i2];
            }
            function Ie(t3, e3, r2, n2) {
              if (t3 = je(t3), Array.isArray(e3)) {
                var o2 = [t3.space, e3, r2];
                e3 = o2[0], r2 = o2[1], n2 = o2[2];
              }
              return e3 = ke.get(e3), t3.coords = e3 === t3.space ? r2.slice() : e3.to(t3.space, r2), void 0 !== n2 && (t3.alpha = n2), t3;
            }
            function De(t3, e3, r2) {
              if (t3 = je(t3), 2 === arguments.length && "object" === te(arguments[1])) {
                var n2 = arguments[1];
                for (var o2 in n2) De(t3, o2, n2[o2]);
              } else if ("function" == typeof r2 && (r2 = r2(Be(t3, e3))), "alpha" === e3) t3.alpha = r2;
              else {
                var i2 = ke.resolveCoord(e3, t3.space), a2 = i2.space, u2 = i2.index, c2 = Re(t3, a2);
                c2[u2] = r2, Ie(t3, a2, c2);
              }
              return t3;
            }
            Ie.returns = "color", De.returns = "color";
            var Le = new ke({ id: "xyz-d50", name: "XYZ D50", white: "D50", base: Ae, fromBase: function(t3) {
              return Me(Ae.white, "D50", t3);
            }, toBase: function(t3) {
              return Me("D50", Ae.white, t3);
            } }), Fe = 216 / 24389, Ne = 24 / 116, ze = 24389 / 27, We = Se.D50, Ge = new ke({ id: "lab", name: "Lab", coords: { l: { refRange: [0, 100], name: "Lightness" }, a: { refRange: [-125, 125] }, b: { refRange: [-125, 125] } }, white: We, base: Le, fromBase: function(t3) {
              var e3 = t3.map(function(t4, e4) {
                return t4 / We[e4];
              }), r2 = e3.map(function(t4) {
                return t4 > Fe ? Math.cbrt(t4) : (ze * t4 + 16) / 116;
              });
              return [116 * r2[1] - 16, 500 * (r2[0] - r2[1]), 200 * (r2[1] - r2[2])];
            }, toBase: function(t3) {
              var e3 = Lt(t3, 3), r2 = e3[0], n2 = e3[1], o2 = e3[2], i2 = [];
              return i2[1] = (r2 + 16) / 116, i2[0] = n2 / 500 + i2[1], i2[2] = i2[1] - o2 / 200, [i2[0] > Ne ? Math.pow(i2[0], 3) : (116 * i2[0] - 16) / ze, t3[0] > 8 ? Math.pow((t3[0] + 16) / 116, 3) : t3[0] / ze, i2[2] > Ne ? Math.pow(i2[2], 3) : (116 * i2[2] - 16) / ze].map(function(t4, e4) {
                return t4 * We[e4];
              });
            }, formats: { lab: { coords: ["<percentage> | <number>", "<number> | <percentage>", "<number> | <percentage>"] } } });
            function He(t3) {
              return "number" != typeof t3 ? t3 : (t3 % 360 + 360) % 360;
            }
            function qe(t3, e3) {
              var r2 = Lt(e3, 2), n2 = r2[0], o2 = r2[1], i2 = re(n2), a2 = re(o2);
              if (i2 && a2) return [n2, o2];
              if (i2 ? n2 = o2 : a2 && (o2 = n2), "raw" === t3) return e3;
              n2 = He(n2);
              var u2 = (o2 = He(o2)) - n2;
              return "increasing" === t3 ? u2 < 0 && (o2 += 360) : "decreasing" === t3 ? u2 > 0 && (n2 += 360) : "longer" === t3 ? -180 < u2 && u2 < 180 && (u2 > 0 ? n2 += 360 : o2 += 360) : "shorter" === t3 && (u2 > 180 ? n2 += 360 : u2 < -180 && (o2 += 360)), [n2, o2];
            }
            var $e = new ke({ id: "lch", name: "LCH", coords: { l: { refRange: [0, 100], name: "Lightness" }, c: { refRange: [0, 150], name: "Chroma" }, h: { refRange: [0, 360], type: "angle", name: "Hue" } }, base: Ge, fromBase: function(t3) {
              if (void 0 === this.\u03B5) {
                var e3 = Object.values(this.base.coords)[1].refRange, r2 = e3[1] - e3[0];
                this.\u03B5 = r2 / 1e5;
              }
              var n2 = Lt(t3, 3), o2 = n2[0], i2 = n2[1], a2 = n2[2], u2 = Math.abs(i2) < this.\u03B5 && Math.abs(a2) < this.\u03B5, c2 = u2 ? null : He(180 * Math.atan2(a2, i2) / Math.PI);
              return [o2, u2 ? 0 : Math.sqrt(Math.pow(i2, 2) + Math.pow(a2, 2)), c2];
            }, toBase: function(t3) {
              var e3 = Lt(t3, 3), r2 = e3[0], n2 = e3[1], o2 = e3[2], i2 = null, a2 = null;
              return re(o2) || (i2 = (n2 = n2 < 0 ? 0 : n2) * Math.cos(o2 * Math.PI / 180), a2 = n2 * Math.sin(o2 * Math.PI / 180)), [r2, i2, a2];
            }, formats: { lch: { coords: ["<percentage> | <number>", "<number> | <percentage>", "<number> | <angle>"] } } }), Ye = Math.pow(25, 7), Ue = Math.PI, Je = 180 / Ue, Ve = Ue / 180;
            function Xe(t3) {
              var e3 = t3 * t3;
              return e3 * e3 * e3 * t3;
            }
            function Ke(t3, e3) {
              var r2 = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : {}, n2 = r2.kL, o2 = void 0 === n2 ? 1 : n2, i2 = r2.kC, a2 = void 0 === i2 ? 1 : i2, u2 = r2.kH, c2 = void 0 === u2 ? 1 : u2, s2 = Lt(je([t3, e3]), 2);
              t3 = s2[0], e3 = s2[1];
              var l2 = Lt(Ge.from(t3), 3), f2 = l2[0], p2 = l2[1], h2 = l2[2], y2 = $e.from(Ge, [f2, p2, h2])[1], d2 = Lt(Ge.from(e3), 3), g2 = d2[0], v2 = d2[1], m2 = d2[2], b2 = $e.from(Ge, [g2, v2, m2])[1];
              y2 < 0 && (y2 = 0), b2 < 0 && (b2 = 0);
              var w2 = Xe((y2 + b2) / 2), S2 = 0.5 * (1 - Math.sqrt(w2 / (w2 + Ye))), O2 = (1 + S2) * p2, M2 = (1 + S2) * v2, x2 = Math.sqrt(Math.pow(O2, 2) + Math.pow(h2, 2)), _2 = Math.sqrt(Math.pow(M2, 2) + Math.pow(m2, 2)), E2 = 0 === O2 && 0 === h2 ? 0 : Math.atan2(h2, O2), j2 = 0 === M2 && 0 === m2 ? 0 : Math.atan2(m2, M2);
              E2 < 0 && (E2 += 2 * Ue), j2 < 0 && (j2 += 2 * Ue);
              var k2, C2 = g2 - f2, A2 = _2 - x2, P2 = (j2 *= Je) - (E2 *= Je), T2 = E2 + j2, R2 = Math.abs(P2);
              x2 * _2 === 0 ? k2 = 0 : R2 <= 180 ? k2 = P2 : P2 > 180 ? k2 = P2 - 360 : P2 < -180 ? k2 = P2 + 360 : ve.warn("the unthinkable has happened");
              var B2, I2 = 2 * Math.sqrt(_2 * x2) * Math.sin(k2 * Ve / 2), D2 = (f2 + g2) / 2, L2 = (x2 + _2) / 2, F2 = Xe(L2);
              B2 = x2 * _2 === 0 ? T2 : R2 <= 180 ? T2 / 2 : T2 < 360 ? (T2 + 360) / 2 : (T2 - 360) / 2;
              var N2 = Math.pow(D2 - 50, 2), z2 = 1 + 0.015 * N2 / Math.sqrt(20 + N2), W2 = 1 + 0.045 * L2, G2 = 1;
              G2 -= 0.17 * Math.cos((B2 - 30) * Ve), G2 += 0.24 * Math.cos(2 * B2 * Ve), G2 += 0.32 * Math.cos((3 * B2 + 6) * Ve);
              var H2 = 1 + 0.015 * L2 * (G2 -= 0.2 * Math.cos((4 * B2 - 63) * Ve)), q2 = 30 * Math.exp(-1 * Math.pow((B2 - 275) / 25, 2)), $2 = 2 * Math.sqrt(F2 / (F2 + Ye)), Y2 = -1 * Math.sin(2 * q2 * Ve) * $2, U2 = Math.pow(C2 / (o2 * z2), 2);
              return U2 += Math.pow(A2 / (a2 * W2), 2), U2 += Math.pow(I2 / (c2 * H2), 2), U2 += Y2 * (A2 / (a2 * W2)) * (I2 / (c2 * H2)), Math.sqrt(U2);
            }
            var Qe = [[0.819022437996703, 0.3619062600528904, -0.1288737815209879], [0.0329836539323885, 0.9292868615863434, 0.0361446663506424], [0.0481771893596242, 0.2642395317527308, 0.6335478284694309]], Ze = [[1.2268798758459243, -0.5578149944602171, 0.2813910456659647], [-0.0405757452148008, 1.112286803280317, -0.0717110580655164], [-0.0763729366746601, -0.4214933324022432, 1.5869240198367816]], tr = [[0.210454268309314, 0.7936177747023054, -0.0040720430116193], [1.9779985324311684, -2.42859224204858, 0.450593709617411], [0.0259040424655478, 0.7827717124575296, -0.8086757549230774]], er = [[1, 0.3963377773761749, 0.2158037573099136], [1, -0.1055613458156586, -0.0638541728258133], [1, -0.0894841775298119, -1.2914855480194092]], rr = new ke({ id: "oklab", name: "Oklab", coords: { l: { refRange: [0, 1], name: "Lightness" }, a: { refRange: [-0.4, 0.4] }, b: { refRange: [-0.4, 0.4] } }, white: "D65", base: Ae, fromBase: function(t3) {
              var e3 = Qt(t3, Qe);
              return e3[0] = Math.cbrt(e3[0]), e3[1] = Math.cbrt(e3[1]), e3[2] = Math.cbrt(e3[2]), Qt(e3, tr, e3);
            }, toBase: function(t3) {
              var e3 = Qt(t3, er);
              return e3[0] = Math.pow(e3[0], 3), e3[1] = Math.pow(e3[1], 3), e3[2] = Math.pow(e3[2], 3), Qt(e3, Ze, e3);
            }, formats: { oklab: { coords: ["<percentage> | <number>", "<number> | <percentage>", "<number> | <percentage>"] } } });
            function nr(t3, e3) {
              var r2 = Lt(je([t3, e3]), 2);
              t3 = r2[0], e3 = r2[1];
              var n2 = Lt(rr.from(t3), 3), o2 = n2[0], i2 = n2[1], a2 = n2[2], u2 = Lt(rr.from(e3), 3), c2 = o2 - u2[0], s2 = i2 - u2[1], l2 = a2 - u2[2];
              return Math.sqrt(Math.pow(c2, 2) + Math.pow(s2, 2) + Math.pow(l2, 2));
            }
            function or(t3, e3) {
              var r2 = (arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : {}).epsilon, n2 = void 0 === r2 ? 75e-6 : r2;
              t3 = je(t3), e3 || (e3 = t3.space), e3 = ke.get(e3);
              var o2 = t3.coords;
              return e3 !== t3.space && (o2 = e3.from(t3)), e3.inGamut(o2, { epsilon: n2 });
            }
            function ir(t3) {
              return { space: t3.space, coords: t3.coords.slice(), alpha: t3.alpha };
            }
            function ar(t3, e3) {
              var r2 = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : "lab", n2 = (r2 = ke.get(r2)).from(t3), o2 = r2.from(e3);
              return Math.sqrt(n2.reduce(function(t4, e4, r3) {
                var n3 = o2[r3];
                return re(e4) || re(n3) ? t4 : t4 + Math.pow(n3 - e4, 2);
              }, 0));
            }
            var ur = Math.PI / 180, cr = new ke({ id: "xyz-abs-d65", cssId: "--xyz-abs-d65", name: "Absolute XYZ D65", coords: { x: { refRange: [0, 9504.7], name: "Xa" }, y: { refRange: [0, 1e4], name: "Ya" }, z: { refRange: [0, 10888.3], name: "Za" } }, base: Ae, fromBase: function(t3) {
              return t3.map(function(t4) {
                return 203 * t4;
              });
            }, toBase: function(t3) {
              return t3.map(function(t4) {
                return t4 / 203;
              });
            } }), sr = 1.15, lr = 0.66, fr = 2610 / Math.pow(2, 14), pr = Math.pow(2, 14) / 2610, hr = 3424 / Math.pow(2, 12), yr = 2413 / Math.pow(2, 7), dr = 2392 / Math.pow(2, 7), gr = 1.7 * 2523 / Math.pow(2, 5), vr = Math.pow(2, 5) / (1.7 * 2523), mr = -0.56, br = 16295499532821565e-27, wr = [[0.41478972, 0.579999, 0.014648], [-0.20151, 1.120649, 0.0531008], [-0.0166008, 0.2648, 0.6684799]], Sr = [[1.9242264357876067, -1.0047923125953657, 0.037651404030618], [0.35031676209499907, 0.7264811939316552, -0.06538442294808501], [-0.09098281098284752, -0.3127282905230739, 1.5227665613052603]], Or = [[0.5, 0.5, 0], [3.524, -4.066708, 0.542708], [0.199076, 1.096799, -1.295875]], Mr = [[1, 0.13860504327153927, 0.05804731615611883], [1, -0.1386050432715393, -0.058047316156118904], [1, -0.09601924202631895, -0.811891896056039]], xr = new ke({ id: "jzazbz", name: "Jzazbz", coords: { jz: { refRange: [0, 1], name: "Jz" }, az: { refRange: [-0.21, 0.21] }, bz: { refRange: [-0.21, 0.21] } }, base: cr, fromBase: function(t3) {
              var e3 = Lt(t3, 3), r2 = e3[0], n2 = e3[1], o2 = e3[2], i2 = Qt([sr * r2 - (sr - 1) * o2, lr * n2 - (lr - 1) * r2, o2], wr), a2 = Lt(Qt(i2.map(function(t4) {
                var e4 = hr + yr * le(t4 / 1e4, fr), r3 = 1 + dr * le(t4 / 1e4, fr);
                return le(e4 / r3, gr);
              }), Or), 3), u2 = a2[0], c2 = a2[1], s2 = a2[2];
              return [(1 + mr) * u2 / (1 + mr * u2) - br, c2, s2];
            }, toBase: function(t3) {
              var e3 = Lt(t3, 3), r2 = e3[0], n2 = e3[1], o2 = e3[2], i2 = Qt([(r2 + br) / (1 + mr - mr * (r2 + br)), n2, o2], Mr), a2 = Lt(Qt(i2.map(function(t4) {
                var e4 = hr - le(t4, vr), r3 = dr * le(t4, vr) - yr;
                return 1e4 * le(e4 / r3, pr);
              }), Sr), 3), u2 = a2[0], c2 = a2[1], s2 = a2[2], l2 = (u2 + (sr - 1) * s2) / sr;
              return [l2, (c2 + (lr - 1) * l2) / lr, s2];
            }, formats: { jzazbz: { coords: ["<percentage> | <number>", "<number> | <percentage>", "<number> | <percentage>"] } } }), _r = new ke({ id: "jzczhz", name: "JzCzHz", coords: { jz: { refRange: [0, 1], name: "Jz" }, cz: { refRange: [0, 0.26], name: "Chroma" }, hz: { refRange: [0, 360], type: "angle", name: "Hue" } }, base: xr, fromBase: $e.fromBase, toBase: $e.toBase, formats: { jzczhz: { coords: ["<percentage> | <number>", "<number> | <percentage>", "<number> | <angle>"] } } }), Er = 0.8359375, jr = 2413 / 128, kr = 18.6875, Cr = 2610 / 16384, Ar = 16384 / 2610, Pr = 32 / 2523, Tr = [[0.3592832590121217, 0.6976051147779502, -0.035891593232029], [-0.1920808463704993, 1.100476797037432, 0.0753748658519118], [0.0070797844607479, 0.0748396662186362, 0.8433265453898765]], Rr = [[0.5, 0.5, 0], [6610 / 4096, -13613 / 4096, 7003 / 4096], [17933 / 4096, -17390 / 4096, -543 / 4096]], Br = [[0.9999999999999998, 0.0086090370379328, 0.111029625003026], [0.9999999999999998, -0.0086090370379328, -0.1110296250030259], [0.9999999999999998, 0.5600313357106791, -0.3206271749873188]], Ir = [[2.0701522183894223, -1.3263473389671563, 0.2066510476294053], [0.3647385209748072, 0.6805660249472273, -0.0453045459220347], [-0.0497472075358123, -0.0492609666966131, 1.1880659249923042]], Dr = new ke({ id: "ictcp", name: "ICTCP", coords: { i: { refRange: [0, 1], name: "I" }, ct: { refRange: [-0.5, 0.5], name: "CT" }, cp: { refRange: [-0.5, 0.5], name: "CP" } }, base: cr, fromBase: function(t3) {
              return e3 = Qt(t3, Tr), Qt(e3.map(function(t4) {
                var e4 = Er + jr * Math.pow(t4 / 1e4, Cr), r2 = 1 + kr * Math.pow(t4 / 1e4, Cr);
                return Math.pow(e4 / r2, 78.84375);
              }), Rr);
              var e3;
            }, toBase: function(t3) {
              var e3 = function(t4) {
                return Qt(t4, Br).map(function(t5) {
                  var e4 = Math.max(Math.pow(t5, Pr) - Er, 0), r2 = jr - kr * Math.pow(t5, Pr);
                  return 1e4 * Math.pow(e4 / r2, Ar);
                });
              }(t3);
              return Qt(e3, Ir);
            }, formats: { ictcp: { coords: ["<percentage> | <number>", "<number> | <percentage>", "<number> | <percentage>"] } } }), Lr = Se.D65, Fr = 1 / 0.42, Nr = 2 * Math.PI, zr = [[0.401288, 0.650173, -0.051461], [-0.250268, 1.204414, 0.045854], [-2079e-6, 0.048952, 0.953127]], Wr = [[1.8620678550872327, -1.0112546305316843, 0.14918677544445175], [0.38752654323613717, 0.6214474419314753, -0.008973985167612518], [-0.015841498849333856, -0.03412293802851557, 1.0499644368778496]], Gr = [[460, 451, 288], [460, -891, -261], [460, -220, -6300]], Hr = { dark: [0.8, 0.525, 0.8], dim: [0.9, 0.59, 0.9], average: [1, 0.69, 1] }, qr = { h: [20.14, 90, 164.25, 237.53, 380.14], e: [0.8, 0.7, 1, 1.2, 0.8], H: [0, 100, 200, 300, 400] }, $r = 180 / Math.PI, Yr = Math.PI / 180;
            function Ur(t3, e3) {
              var r2 = t3.map(function(t4) {
                var r3 = le(e3 * Math.abs(t4) * 0.01, 0.42);
                return 400 * se(r3, t4) / (r3 + 27.13);
              });
              return r2;
            }
            function Jr(t3, e3, r2, n2, o2) {
              var i2 = {};
              i2.discounting = o2, i2.refWhite = t3, i2.surround = n2;
              var a2 = t3.map(function(t4) {
                return 100 * t4;
              });
              i2.la = e3, i2.yb = r2;
              var u2 = a2[1], c2 = Qt(a2, zr), s2 = Hr[i2.surround], l2 = s2[0];
              i2.c = s2[1], i2.nc = s2[2];
              var f2 = 1 / (5 * i2.la + 1), p2 = Math.pow(f2, 4);
              i2.fl = p2 * i2.la + 0.1 * (1 - p2) * (1 - p2) * Math.cbrt(5 * i2.la), i2.flRoot = Math.pow(i2.fl, 0.25), i2.n = i2.yb / u2, i2.z = 1.48 + Math.sqrt(i2.n), i2.nbb = 0.725 * Math.pow(i2.n, -0.2), i2.ncb = i2.nbb;
              var h2 = Math.max(Math.min(l2 * (1 - 1 / 3.6 * Math.exp((-i2.la - 42) / 92)), 1), 0);
              i2.dRgb = c2.map(function(t4) {
                return ie(1, u2 / t4, h2);
              }), i2.dRgbInv = i2.dRgb.map(function(t4) {
                return 1 / t4;
              });
              var y2 = c2.map(function(t4, e4) {
                return t4 * i2.dRgb[e4];
              }), d2 = Ur(y2, i2.fl);
              return i2.aW = i2.nbb * (2 * d2[0] + d2[1] + 0.05 * d2[2]), i2;
            }
            var Vr = Jr(Lr, 64 / Math.PI * 0.2, 20, "average", false);
            function Xr(t3, e3) {
              if (!(void 0 !== t3.J ^ void 0 !== t3.Q)) throw new Error("Conversion requires one and only one: 'J' or 'Q'");
              if (!(void 0 !== t3.C ^ void 0 !== t3.M ^ void 0 !== t3.s)) throw new Error("Conversion requires one and only one: 'C', 'M' or 's'");
              if (!(void 0 !== t3.h ^ void 0 !== t3.H)) throw new Error("Conversion requires one and only one: 'h' or 'H'");
              if (0 === t3.J || 0 === t3.Q) return [0, 0, 0];
              var r2;
              r2 = void 0 !== t3.h ? He(t3.h) * Yr : function(t4) {
                var e4 = (t4 % 400 + 400) % 400, r3 = Math.floor(0.01 * e4);
                e4 %= 100;
                var n3 = Lt(qr.h.slice(r3, r3 + 2), 2), o3 = n3[0], i3 = n3[1], a3 = Lt(qr.e.slice(r3, r3 + 2), 2), u3 = a3[0], c3 = a3[1];
                return He((e4 * (c3 * o3 - u3 * i3) - 100 * o3 * c3) / (e4 * (c3 - u3) - 100 * c3));
              }(t3.H) * Yr;
              var n2 = Math.cos(r2), o2 = Math.sin(r2), i2 = 0;
              void 0 !== t3.J ? i2 = 0.1 * le(t3.J, 0.5) : void 0 !== t3.Q && (i2 = 0.25 * e3.c * t3.Q / ((e3.aW + 4) * e3.flRoot));
              var a2 = 0;
              void 0 !== t3.C ? a2 = t3.C / i2 : void 0 !== t3.M ? a2 = t3.M / e3.flRoot / i2 : void 0 !== t3.s && (a2 = 4e-4 * Math.pow(t3.s, 2) * (e3.aW + 4) / e3.c);
              var u2, c2, s2, l2 = le(a2 * Math.pow(1.64 - Math.pow(0.29, e3.n), -0.73), 10 / 9), f2 = 0.25 * (Math.cos(r2 + 2) + 3.8), p2 = e3.aW * le(i2, 2 / e3.c / e3.z), h2 = 5e4 / 13 * e3.nc * e3.ncb * f2, y2 = p2 / e3.nbb, d2 = 23 * (y2 + 0.305) * fe(l2, 23 * h2 + l2 * (11 * n2 + 108 * o2)), g2 = (u2 = Qt([y2, d2 * n2, d2 * o2], Gr).map(function(t4) {
                return 1 * t4 / 1403;
              }), c2 = e3.fl, s2 = 100 / c2 * Math.pow(27.13, Fr), u2.map(function(t4) {
                var e4 = Math.abs(t4);
                return se(s2 * le(e4 / (400 - e4), Fr), t4);
              }));
              return Qt(g2.map(function(t4, r3) {
                return t4 * e3.dRgbInv[r3];
              }), Wr).map(function(t4) {
                return t4 / 100;
              });
            }
            function Kr(t3, e3) {
              var r2 = t3.map(function(t4) {
                return 100 * t4;
              }), n2 = Ur(Qt(r2, zr).map(function(t4, r3) {
                return t4 * e3.dRgb[r3];
              }), e3.fl), o2 = n2[0] + (-12 * n2[1] + n2[2]) / 11, i2 = (n2[0] + n2[1] - 2 * n2[2]) / 9, a2 = (Math.atan2(i2, o2) % Nr + Nr) % Nr, u2 = 0.25 * (Math.cos(a2 + 2) + 3.8), c2 = le(5e4 / 13 * e3.nc * e3.ncb * fe(u2 * Math.sqrt(Math.pow(o2, 2) + Math.pow(i2, 2)), n2[0] + n2[1] + 1.05 * n2[2] + 0.305), 0.9) * Math.pow(1.64 - Math.pow(0.29, e3.n), 0.73), s2 = le(e3.nbb * (2 * n2[0] + n2[1] + 0.05 * n2[2]) / e3.aW, 0.5 * e3.c * e3.z), l2 = 100 * le(s2, 2), f2 = 4 / e3.c * s2 * (e3.aW + 4) * e3.flRoot, p2 = c2 * s2, h2 = p2 * e3.flRoot, y2 = He(a2 * $r), d2 = function(t4) {
                var e4 = He(t4);
                e4 <= qr.h[0] && (e4 += 360);
                var r3 = pe(qr.h, e4) - 1, n3 = Lt(qr.h.slice(r3, r3 + 2), 2), o3 = n3[0], i3 = n3[1], a3 = Lt(qr.e.slice(r3, r3 + 2), 2), u3 = a3[0], c3 = a3[1], s3 = (e4 - o3) / u3;
                return qr.H[r3] + 100 * s3 / (s3 + (i3 - e4) / c3);
              }(y2);
              return { J: l2, C: p2, h: y2, s: 50 * le(e3.c * c2 / (e3.aW + 4), 0.5), Q: f2, M: h2, H: d2 };
            }
            var Qr = new ke({ id: "cam16-jmh", cssId: "--cam16-jmh", name: "CAM16-JMh", coords: { j: { refRange: [0, 100], name: "J" }, m: { refRange: [0, 105], name: "Colorfulness" }, h: { refRange: [0, 360], type: "angle", name: "Hue" } }, base: Ae, fromBase: function(t3) {
              void 0 === this.\u03B5 && (this.\u03B5 = Object.values(this.coords)[1].refRange[1] / 1e5);
              var e3 = Kr(t3, Vr), r2 = Math.abs(e3.M) < this.\u03B5;
              return [e3.J, r2 ? 0 : e3.M, r2 ? null : e3.h];
            }, toBase: function(t3) {
              return Xr({ J: t3[0], M: t3[1], h: t3[2] }, Vr);
            } }), Zr = Se.D65, tn = 216 / 24389, en = 24389 / 27;
            function rn(t3) {
              return t3 > 8 ? Math.pow((t3 + 16) / 116, 3) : t3 / en;
            }
            var nn = Jr(Zr, 200 / Math.PI * rn(50), 100 * rn(50), "average", false), on = new ke({ id: "hct", name: "HCT", coords: { h: { refRange: [0, 360], type: "angle", name: "Hue" }, c: { refRange: [0, 145], name: "Colorfulness" }, t: { refRange: [0, 100], name: "Tone" } }, base: Ae, fromBase: function(t3) {
              void 0 === this.\u03B5 && (this.\u03B5 = Object.values(this.coords)[1].refRange[1] / 1e5);
              var e3 = function(t4) {
                var e4 = function(t5) {
                  return 116 * (t5 > tn ? Math.cbrt(t5) : (en * t5 + 16) / 116) - 16;
                }(t4[1]);
                if (0 === e4) return [0, 0, 0];
                var r2 = Kr(t4, nn);
                return [He(r2.h), r2.C, e4];
              }(t3);
              return e3[1] < this.\u03B5 && (e3[1] = 0, e3[0] = null), e3;
            }, toBase: function(t3) {
              return function(t4, e3) {
                var r2 = Lt(t4, 3), n2 = r2[0], o2 = r2[1], i2 = r2[2], a2 = [], u2 = 0;
                if (0 === i2) return [0, 0, 0];
                var c2 = rn(i2);
                u2 = i2 > 0 ? 0.00379058511492914 * Math.pow(i2, 2) + 0.608983189401032 * i2 + 0.9155088574762233 : 9514440756550361e-21 * Math.pow(i2, 2) + 0.08693057439788597 * i2 - 21.928975842194614;
                for (var s2 = 0, l2 = 1 / 0; s2 <= 15; ) {
                  a2 = Xr({ J: u2, C: o2, h: n2 }, e3);
                  var f2 = Math.abs(a2[1] - c2);
                  if (f2 < l2) {
                    if (f2 <= 2e-12) return a2;
                    l2 = f2;
                  }
                  u2 -= (a2[1] - c2) * u2 / (2 * a2[1]), s2 += 1;
                }
                return Xr({ J: u2, C: o2, h: n2 }, e3);
              }(t3, nn);
            }, formats: { color: { id: "--hct", coords: ["<number> | <angle>", "<percentage> | <number>", "<percentage> | <number>"] } } }), an = Math.PI / 180, un = [1, 7e-3, 0.0228];
            function cn(t3) {
              t3[1] < 0 && (t3 = on.fromBase(on.toBase(t3)));
              var e3 = Math.log(Math.max(1 + un[2] * t3[1] * nn.flRoot, 1)) / un[2], r2 = t3[0] * an, n2 = e3 * Math.cos(r2), o2 = e3 * Math.sin(r2);
              return [t3[2], n2, o2];
            }
            var sn = { deltaE76: function(t3, e3) {
              return ar(t3, e3, "lab");
            }, deltaECMC: function(t3, e3) {
              var r2 = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : {}, n2 = r2.l, o2 = void 0 === n2 ? 2 : n2, i2 = r2.c, a2 = void 0 === i2 ? 1 : i2, u2 = Lt(je([t3, e3]), 2);
              t3 = u2[0], e3 = u2[1];
              var c2 = Lt(Ge.from(t3), 3), s2 = c2[0], l2 = c2[1], f2 = c2[2], p2 = Lt($e.from(Ge, [s2, l2, f2]), 3), h2 = p2[1], y2 = p2[2], d2 = Lt(Ge.from(e3), 3), g2 = d2[0], v2 = d2[1], m2 = d2[2], b2 = $e.from(Ge, [g2, v2, m2])[1];
              h2 < 0 && (h2 = 0), b2 < 0 && (b2 = 0);
              var w2 = s2 - g2, S2 = h2 - b2, O2 = l2 - v2, M2 = f2 - m2, x2 = Math.pow(O2, 2) + Math.pow(M2, 2) - Math.pow(S2, 2), _2 = 0.511;
              s2 >= 16 && (_2 = 0.040975 * s2 / (1 + 0.01765 * s2));
              var E2, j2 = 0.0638 * h2 / (1 + 0.0131 * h2) + 0.638;
              re(y2) && (y2 = 0), E2 = y2 >= 164 && y2 <= 345 ? 0.56 + Math.abs(0.2 * Math.cos((y2 + 168) * ur)) : 0.36 + Math.abs(0.4 * Math.cos((y2 + 35) * ur));
              var k2 = Math.pow(h2, 4), C2 = Math.sqrt(k2 / (k2 + 1900)), A2 = j2 * (C2 * E2 + 1 - C2), P2 = Math.pow(w2 / (o2 * _2), 2);
              return P2 += Math.pow(S2 / (a2 * j2), 2), P2 += x2 / Math.pow(A2, 2), Math.sqrt(P2);
            }, deltaE2000: Ke, deltaEJz: function(t3, e3) {
              var r2 = Lt(je([t3, e3]), 2);
              t3 = r2[0], e3 = r2[1];
              var n2 = Lt(_r.from(t3), 3), o2 = n2[0], i2 = n2[1], a2 = n2[2], u2 = Lt(_r.from(e3), 3), c2 = u2[0], s2 = u2[1], l2 = u2[2], f2 = o2 - c2, p2 = i2 - s2;
              re(a2) && re(l2) ? (a2 = 0, l2 = 0) : re(a2) ? a2 = l2 : re(l2) && (l2 = a2);
              var h2 = a2 - l2, y2 = 2 * Math.sqrt(i2 * s2) * Math.sin(h2 / 2 * (Math.PI / 180));
              return Math.sqrt(Math.pow(f2, 2) + Math.pow(p2, 2) + Math.pow(y2, 2));
            }, deltaEITP: function(t3, e3) {
              var r2 = Lt(je([t3, e3]), 2);
              t3 = r2[0], e3 = r2[1];
              var n2 = Lt(Dr.from(t3), 3), o2 = n2[0], i2 = n2[1], a2 = n2[2], u2 = Lt(Dr.from(e3), 3), c2 = u2[0], s2 = u2[1], l2 = u2[2];
              return 720 * Math.sqrt(Math.pow(o2 - c2, 2) + 0.25 * Math.pow(i2 - s2, 2) + Math.pow(a2 - l2, 2));
            }, deltaEOK: nr, deltaEOK2: function(t3, e3) {
              var r2 = Lt(je([t3, e3]), 2);
              t3 = r2[0], e3 = r2[1];
              var n2 = Lt(rr.from(t3), 3), o2 = n2[0], i2 = n2[1], a2 = n2[2], u2 = Lt(rr.from(e3), 3), c2 = o2 - u2[0], s2 = 2 * (i2 - u2[1]), l2 = 2 * (a2 - u2[2]);
              return Math.sqrt(Math.pow(c2, 2) + Math.pow(s2, 2) + Math.pow(l2, 2));
            }, deltaEHCT: function(t3, e3) {
              var r2 = Lt(je([t3, e3]), 2);
              t3 = r2[0], e3 = r2[1];
              var n2 = Lt(cn(on.from(t3)), 3), o2 = n2[0], i2 = n2[1], a2 = n2[2], u2 = Lt(cn(on.from(e3)), 3), c2 = u2[0], s2 = u2[1], l2 = u2[2];
              return Math.sqrt(Math.pow(o2 - c2, 2) + Math.pow(i2 - s2, 2) + Math.pow(a2 - l2, 2));
            } }, ln = { hct: { method: "hct.c", jnd: 2, deltaEMethod: "hct", blackWhiteClamp: {} }, "hct-tonal": { method: "hct.c", jnd: 0, deltaEMethod: "hct", blackWhiteClamp: { channel: "hct.t", min: 0, max: 100 } } };
            function fn(t3) {
              var e3, r2 = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : {}, n2 = r2.method, o2 = void 0 === n2 ? ve.gamut_mapping : n2, i2 = r2.space, a2 = void 0 === i2 ? void 0 : i2, u2 = r2.deltaEMethod, c2 = void 0 === u2 ? "" : u2, s2 = r2.jnd, l2 = void 0 === s2 ? 2 : s2, f2 = r2.blackWhiteClamp, p2 = void 0 === f2 ? void 0 : f2;
              if (t3 = je(t3), Zt(arguments[1]) ? a2 = arguments[1] : a2 || (a2 = t3.space), or(t3, a2 = ke.get(a2), { epsilon: 0 })) return t3;
              if ("css" === o2) e3 = function(t4) {
                var e4 = (arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : {}).space, r3 = 0.02, n3 = 1e-4;
                t4 = je(t4), e4 || (e4 = t4.space), e4 = ke.get(e4);
                var o3 = ke.get("oklch");
                if (e4.isUnbounded) return hn(t4, e4);
                var i3 = hn(t4, o3), a3 = i3.coords[0];
                if (a3 >= 1) {
                  var u3 = hn(pn.WHITE, e4);
                  return u3.alpha = t4.alpha, hn(u3, e4);
                }
                if (a3 <= 0) {
                  var c3 = hn(pn.BLACK, e4);
                  return c3.alpha = t4.alpha, hn(c3, e4);
                }
                if (or(i3, e4, { epsilon: 0 })) return hn(i3, e4);
                function s3(t5) {
                  var r4 = hn(t5, e4), n4 = Object.values(e4.coords);
                  return r4.coords = r4.coords.map(function(t6, e5) {
                    if ("range" in n4[e5]) {
                      var r5 = Lt(n4[e5].range, 2);
                      return ce(r5[0], t6, r5[1]);
                    }
                    return t6;
                  }), r4;
                }
                var l3 = 0, f3 = i3.coords[1], p3 = true, h3 = ir(i3), y3 = s3(h3), d3 = nr(y3, h3);
                if (d3 < r3) return y3;
                for (; f3 - l3 > n3; ) {
                  var g3 = (l3 + f3) / 2;
                  if (h3.coords[1] = g3, p3 && or(h3, e4, { epsilon: 0 })) l3 = g3;
                  else if ((d3 = nr(y3 = s3(h3), h3)) < r3) {
                    if (r3 - d3 < n3) break;
                    p3 = false, l3 = g3;
                  } else f3 = g3;
                }
                return y3;
              }(t3, { space: a2 });
              else {
                if ("clip" === o2 || or(t3, a2)) e3 = hn(t3, a2);
                else {
                  if (Object.prototype.hasOwnProperty.call(ln, o2)) {
                    var h2 = ln[o2];
                    o2 = h2.method, l2 = h2.jnd, c2 = h2.deltaEMethod, p2 = h2.blackWhiteClamp;
                  }
                  var y2 = Ke;
                  if ("" !== c2) {
                    for (var d2 in sn) if ("deltae" + c2.toLowerCase() === d2.toLowerCase()) {
                      y2 = sn[d2];
                      break;
                    }
                  }
                  0 === l2 && (l2 = 1e-16);
                  var g2 = fn(hn(t3, a2), { method: "clip", space: a2 });
                  if (y2(t3, g2) > l2) {
                    if (p2 && 3 === Object.keys(p2).length) {
                      var v2 = ke.resolveCoord(p2.channel), m2 = Be(hn(t3, v2.space), v2.id);
                      if (re(m2) && (m2 = 0), m2 >= p2.max) return hn({ space: "xyz-d65", coords: Se.D65 }, t3.space);
                      if (m2 <= p2.min) return hn({ space: "xyz-d65", coords: [0, 0, 0] }, t3.space);
                    }
                    var b2 = ke.resolveCoord(o2), w2 = b2.space, S2 = b2.id, O2 = hn(t3, w2);
                    O2.coords.forEach(function(t4, e4) {
                      re(t4) && (O2.coords[e4] = 0);
                    });
                    for (var M2 = (b2.range || b2.refRange)[0], x2 = function(t4) {
                      var e4 = t4 ? Math.floor(Math.log10(Math.abs(t4))) : 0;
                      return Math.max(parseFloat("1e".concat(e4 - 2)), 1e-6);
                    }(l2), _2 = M2, E2 = Be(O2, S2); E2 - _2 > x2; ) {
                      var j2 = ir(O2);
                      j2 = fn(j2, { space: a2, method: "clip" }), y2(O2, j2) - l2 < x2 ? _2 = Be(O2, S2) : E2 = Be(O2, S2), De(O2, S2, (_2 + E2) / 2);
                    }
                    e3 = hn(O2, a2);
                  } else e3 = g2;
                }
                if ("clip" === o2 || !or(e3, a2, { epsilon: 0 })) {
                  var k2 = Object.values(a2.coords).map(function(t4) {
                    return t4.range || [];
                  });
                  e3.coords = e3.coords.map(function(t4, e4) {
                    var r3 = Lt(k2[e4], 2), n3 = r3[0], o3 = r3[1];
                    return void 0 !== n3 && (t4 = Math.max(n3, t4)), void 0 !== o3 && (t4 = Math.min(t4, o3)), t4;
                  });
                }
              }
              return a2 !== t3.space && (e3 = hn(e3, t3.space)), t3.coords = e3.coords, t3;
            }
            fn.returns = "color";
            var pn = { WHITE: { space: rr, coords: [1, 0, 0], alpha: 1 }, BLACK: { space: rr, coords: [0, 0, 0], alpha: 1 } };
            function hn(t3, e3) {
              var r2 = (arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : {}).inGamut;
              t3 = je(t3);
              var n2 = (e3 = ke.get(e3)).from(t3), o2 = { space: e3, coords: n2, alpha: t3.alpha };
              return r2 && (o2 = fn(o2, true === r2 ? void 0 : r2)), o2;
            }
            function yn(t3) {
              var e3, r2, n2, o2 = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : {}, i2 = o2.precision, a2 = void 0 === i2 ? ve.precision : i2, u2 = o2.format, c2 = o2.inGamut, s2 = void 0 === c2 || c2, l2 = o2.coords, f2 = o2.alpha, p2 = o2.commas, h2 = je(t3), y2 = u2, d2 = h2.parseMeta;
              d2 && !u2 && (d2.format.canSerialize() && (u2 = d2.format, y2 = d2.formatId), null != l2 || (l2 = d2.types), null != f2 || (f2 = d2.alphaType), null != p2 || (p2 = d2.commas)), y2 && (u2 = null !== (r2 = h2.space.getFormat(u2)) && void 0 !== r2 ? r2 : ke.findFormat(y2)), u2 || (y2 = (u2 = null !== (n2 = h2.space.getFormat("default")) && void 0 !== n2 ? n2 : ke.DEFAULT_FORMAT).name), u2 && u2.space && u2.space !== h2.space && (h2 = hn(h2, u2.space));
              var g2 = h2.coords.slice();
              if (s2 || (s2 = u2.toGamut), s2 && !or(h2) && (g2 = fn(ir(h2), true === s2 ? void 0 : s2).coords), "custom" === u2.type) {
                if (!u2.serialize) throw new TypeError("format ".concat(y2, " can only be used to parse colors, not for serialization"));
                e3 = u2.serialize(g2, h2.alpha, o2);
              } else {
                var v2, m2, b2, w2, S2 = u2.name || "color", O2 = u2.serializeCoords(g2, a2, l2);
                if ("color" === S2) {
                  var M2, x2 = u2.id || (null === (M2 = u2.ids) || void 0 === M2 ? void 0 : M2[0]) || h2.space.cssId || h2.space.id;
                  O2.unshift(x2);
                }
                var _2 = h2.alpha;
                void 0 !== f2 && "object" !== Wt(f2) && (f2 = "string" == typeof f2 ? { type: f2 } : { include: f2 });
                var E2, j2 = null !== (v2 = null === (m2 = f2) || void 0 === m2 ? void 0 : m2.type) && void 0 !== v2 ? v2 : "<number>", k2 = true === (null === (b2 = f2) || void 0 === b2 ? void 0 : b2.include) || true === u2.alpha || false !== (null === (w2 = f2) || void 0 === w2 ? void 0 : w2.include) && false !== u2.alpha && _2 < 1, C2 = "";
                if (null != p2 || (p2 = u2.commas), k2) null !== a2 && ("<percentage>" === j2 && (E2 = "%", _2 *= 100), _2 = ee(_2, { precision: a2, unit: E2 })), C2 = "".concat(p2 ? "," : " /", " ").concat(_2);
                e3 = "".concat(S2, "(").concat(O2.join(p2 ? ", " : " ")).concat(C2, ")");
              }
              return e3;
            }
            hn.returns = "color";
            var dn, gn = new Pe({ id: "rec2020-linear", cssId: "--rec2020-linear", name: "Linear REC.2020", white: "D65", toXYZ_M: [[0.6369580483012914, 0.14461690358620832, 0.1688809751641721], [0.2627002120112671, 0.6779980715188708, 0.05930171646986196], [0, 0.028072693049087428, 1.060985057710791]], fromXYZ_M: [[1.716651187971268, -0.355670783776392, -0.25336628137366], [-0.666684351832489, 1.616481236634939, 0.0157685458139111], [0.017639857445311, -0.042770613257809, 0.942103121235474]] }), vn = new Pe({ id: "rec2020", name: "REC.2020", base: gn, toBase: function(t3) {
              return t3.map(function(t4) {
                var e3 = t4 < 0 ? -1 : 1, r2 = t4 * e3;
                return e3 * Math.pow(r2, 2.4);
              });
            }, fromBase: function(t3) {
              return t3.map(function(t4) {
                var e3 = t4 < 0 ? -1 : 1, r2 = t4 * e3;
                return e3 * Math.pow(r2, 1 / 2.4);
              });
            } }), mn = new Pe({ id: "p3-linear", cssId: "display-p3-linear", name: "Linear P3", white: "D65", toXYZ_M: [[0.4865709486482162, 0.26566769316909306, 0.1982172852343625], [0.2289745640697488, 0.6917385218365064, 0.079286914093745], [0, 0.04511338185890264, 1.043944368900976]], fromXYZ_M: [[2.493496911941425, -0.9313836179191239, -0.40271078445071684], [-0.8294889695615747, 1.7626640603183463, 0.023624685841943577], [0.03584583024378447, -0.07617238926804182, 0.9568845240076872]] }), bn = [[3.2409699419045226, -1.537383177570094, -0.4986107602930034], [-0.9692436362808796, 1.8759675015077202, 0.04155505740717559], [0.05563007969699366, -0.20397695888897652, 1.0569715142428786]], wn = new Pe({ id: "srgb-linear", name: "Linear sRGB", white: "D65", toXYZ_M: [[0.41239079926595934, 0.357584339383878, 0.1804807884018343], [0.21263900587151027, 0.715168678767756, 0.07219231536073371], [0.01933081871559182, 0.11919477979462598, 0.9505321522496607]], fromXYZ_M: bn }), Sn = { aliceblue: [240 / 255, 248 / 255, 1], antiquewhite: [250 / 255, 235 / 255, 215 / 255], aqua: [0, 1, 1], aquamarine: [127 / 255, 1, 212 / 255], azure: [240 / 255, 1, 1], beige: [245 / 255, 245 / 255, 220 / 255], bisque: [1, 228 / 255, 196 / 255], black: [0, 0, 0], blanchedalmond: [1, 235 / 255, 205 / 255], blue: [0, 0, 1], blueviolet: [138 / 255, 43 / 255, 226 / 255], brown: [165 / 255, 42 / 255, 42 / 255], burlywood: [222 / 255, 184 / 255, 135 / 255], cadetblue: [95 / 255, 158 / 255, 160 / 255], chartreuse: [127 / 255, 1, 0], chocolate: [210 / 255, 105 / 255, 30 / 255], coral: [1, 127 / 255, 80 / 255], cornflowerblue: [100 / 255, 149 / 255, 237 / 255], cornsilk: [1, 248 / 255, 220 / 255], crimson: [220 / 255, 20 / 255, 60 / 255], cyan: [0, 1, 1], darkblue: [0, 0, 139 / 255], darkcyan: [0, 139 / 255, 139 / 255], darkgoldenrod: [184 / 255, 134 / 255, 11 / 255], darkgray: [169 / 255, 169 / 255, 169 / 255], darkgreen: [0, 100 / 255, 0], darkgrey: [169 / 255, 169 / 255, 169 / 255], darkkhaki: [189 / 255, 183 / 255, 107 / 255], darkmagenta: [139 / 255, 0, 139 / 255], darkolivegreen: [85 / 255, 107 / 255, 47 / 255], darkorange: [1, 140 / 255, 0], darkorchid: [0.6, 50 / 255, 0.8], darkred: [139 / 255, 0, 0], darksalmon: [233 / 255, 150 / 255, 122 / 255], darkseagreen: [143 / 255, 188 / 255, 143 / 255], darkslateblue: [72 / 255, 61 / 255, 139 / 255], darkslategray: [47 / 255, 79 / 255, 79 / 255], darkslategrey: [47 / 255, 79 / 255, 79 / 255], darkturquoise: [0, 206 / 255, 209 / 255], darkviolet: [148 / 255, 0, 211 / 255], deeppink: [1, 20 / 255, 147 / 255], deepskyblue: [0, 191 / 255, 1], dimgray: [105 / 255, 105 / 255, 105 / 255], dimgrey: [105 / 255, 105 / 255, 105 / 255], dodgerblue: [30 / 255, 144 / 255, 1], firebrick: [178 / 255, 34 / 255, 34 / 255], floralwhite: [1, 250 / 255, 240 / 255], forestgreen: [34 / 255, 139 / 255, 34 / 255], fuchsia: [1, 0, 1], gainsboro: [220 / 255, 220 / 255, 220 / 255], ghostwhite: [248 / 255, 248 / 255, 1], gold: [1, 215 / 255, 0], goldenrod: [218 / 255, 165 / 255, 32 / 255], gray: [128 / 255, 128 / 255, 128 / 255], green: [0, 128 / 255, 0], greenyellow: [173 / 255, 1, 47 / 255], grey: [128 / 255, 128 / 255, 128 / 255], honeydew: [240 / 255, 1, 240 / 255], hotpink: [1, 105 / 255, 180 / 255], indianred: [205 / 255, 92 / 255, 92 / 255], indigo: [75 / 255, 0, 130 / 255], ivory: [1, 1, 240 / 255], khaki: [240 / 255, 230 / 255, 140 / 255], lavender: [230 / 255, 230 / 255, 250 / 255], lavenderblush: [1, 240 / 255, 245 / 255], lawngreen: [124 / 255, 252 / 255, 0], lemonchiffon: [1, 250 / 255, 205 / 255], lightblue: [173 / 255, 216 / 255, 230 / 255], lightcoral: [240 / 255, 128 / 255, 128 / 255], lightcyan: [224 / 255, 1, 1], lightgoldenrodyellow: [250 / 255, 250 / 255, 210 / 255], lightgray: [211 / 255, 211 / 255, 211 / 255], lightgreen: [144 / 255, 238 / 255, 144 / 255], lightgrey: [211 / 255, 211 / 255, 211 / 255], lightpink: [1, 182 / 255, 193 / 255], lightsalmon: [1, 160 / 255, 122 / 255], lightseagreen: [32 / 255, 178 / 255, 170 / 255], lightskyblue: [135 / 255, 206 / 255, 250 / 255], lightslategray: [119 / 255, 136 / 255, 0.6], lightslategrey: [119 / 255, 136 / 255, 0.6], lightsteelblue: [176 / 255, 196 / 255, 222 / 255], lightyellow: [1, 1, 224 / 255], lime: [0, 1, 0], limegreen: [50 / 255, 205 / 255, 50 / 255], linen: [250 / 255, 240 / 255, 230 / 255], magenta: [1, 0, 1], maroon: [128 / 255, 0, 0], mediumaquamarine: [0.4, 205 / 255, 170 / 255], mediumblue: [0, 0, 205 / 255], mediumorchid: [186 / 255, 85 / 255, 211 / 255], mediumpurple: [147 / 255, 112 / 255, 219 / 255], mediumseagreen: [60 / 255, 179 / 255, 113 / 255], mediumslateblue: [123 / 255, 104 / 255, 238 / 255], mediumspringgreen: [0, 250 / 255, 154 / 255], mediumturquoise: [72 / 255, 209 / 255, 0.8], mediumvioletred: [199 / 255, 21 / 255, 133 / 255], midnightblue: [25 / 255, 25 / 255, 112 / 255], mintcream: [245 / 255, 1, 250 / 255], mistyrose: [1, 228 / 255, 225 / 255], moccasin: [1, 228 / 255, 181 / 255], navajowhite: [1, 222 / 255, 173 / 255], navy: [0, 0, 128 / 255], oldlace: [253 / 255, 245 / 255, 230 / 255], olive: [128 / 255, 128 / 255, 0], olivedrab: [107 / 255, 142 / 255, 35 / 255], orange: [1, 165 / 255, 0], orangered: [1, 69 / 255, 0], orchid: [218 / 255, 112 / 255, 214 / 255], palegoldenrod: [238 / 255, 232 / 255, 170 / 255], palegreen: [152 / 255, 251 / 255, 152 / 255], paleturquoise: [175 / 255, 238 / 255, 238 / 255], palevioletred: [219 / 255, 112 / 255, 147 / 255], papayawhip: [1, 239 / 255, 213 / 255], peachpuff: [1, 218 / 255, 185 / 255], peru: [205 / 255, 133 / 255, 63 / 255], pink: [1, 192 / 255, 203 / 255], plum: [221 / 255, 160 / 255, 221 / 255], powderblue: [176 / 255, 224 / 255, 230 / 255], purple: [128 / 255, 0, 128 / 255], rebeccapurple: [0.4, 0.2, 0.6], red: [1, 0, 0], rosybrown: [188 / 255, 143 / 255, 143 / 255], royalblue: [65 / 255, 105 / 255, 225 / 255], saddlebrown: [139 / 255, 69 / 255, 19 / 255], salmon: [250 / 255, 128 / 255, 114 / 255], sandybrown: [244 / 255, 164 / 255, 96 / 255], seagreen: [46 / 255, 139 / 255, 87 / 255], seashell: [1, 245 / 255, 238 / 255], sienna: [160 / 255, 82 / 255, 45 / 255], silver: [192 / 255, 192 / 255, 192 / 255], skyblue: [135 / 255, 206 / 255, 235 / 255], slateblue: [106 / 255, 90 / 255, 205 / 255], slategray: [112 / 255, 128 / 255, 144 / 255], slategrey: [112 / 255, 128 / 255, 144 / 255], snow: [1, 250 / 255, 250 / 255], springgreen: [0, 1, 127 / 255], steelblue: [70 / 255, 130 / 255, 180 / 255], tan: [210 / 255, 180 / 255, 140 / 255], teal: [0, 128 / 255, 128 / 255], thistle: [216 / 255, 191 / 255, 216 / 255], tomato: [1, 99 / 255, 71 / 255], turquoise: [64 / 255, 224 / 255, 208 / 255], violet: [238 / 255, 130 / 255, 238 / 255], wheat: [245 / 255, 222 / 255, 179 / 255], white: [1, 1, 1], whitesmoke: [245 / 255, 245 / 255, 245 / 255], yellow: [1, 1, 0], yellowgreen: [154 / 255, 205 / 255, 50 / 255] }, On = Array(3).fill("<percentage> | <number>[0, 255]"), Mn = Array(3).fill("<number>[0, 255]"), xn = new Pe({ id: "srgb", name: "sRGB", base: wn, fromBase: function(t3) {
              return t3.map(function(t4) {
                var e3 = t4 < 0 ? -1 : 1, r2 = t4 * e3;
                return r2 > 31308e-7 ? e3 * (1.055 * Math.pow(r2, 1 / 2.4) - 0.055) : 12.92 * t4;
              });
            }, toBase: function(t3) {
              return t3.map(function(t4) {
                var e3 = t4 < 0 ? -1 : 1, r2 = t4 * e3;
                return r2 <= 0.04045 ? t4 / 12.92 : e3 * Math.pow((r2 + 0.055) / 1.055, 2.4);
              });
            }, formats: { rgb: { coords: On }, rgb_number: { name: "rgb", commas: true, coords: Mn, alpha: false }, color: {}, rgba: { coords: On, commas: true, alpha: true }, rgba_number: { name: "rgba", commas: true, coords: Mn }, hex: { type: "custom", toGamut: true, test: function(t3) {
              return /^#(([a-f0-9]{2}){3,4}|[a-f0-9]{3,4})$/i.test(t3);
            }, parse: function(t3) {
              t3.length <= 5 && (t3 = t3.replace(/[a-f0-9]/gi, "$&$&"));
              var e3 = [];
              return t3.replace(/[a-f0-9]{2}/gi, function(t4) {
                e3.push(parseInt(t4, 16) / 255);
              }), { spaceId: "srgb", coords: e3.slice(0, 3), alpha: e3.slice(3)[0] };
            }, serialize: function(t3, e3) {
              var r2 = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : {}, n2 = r2.collapse, o2 = void 0 === n2 || n2, i2 = r2.alpha;
              (false !== i2 && e3 < 1 || true === i2) && t3.push(e3), t3 = t3.map(function(t4) {
                return Math.round(255 * t4);
              });
              var a2 = o2 && t3.every(function(t4) {
                return t4 % 17 == 0;
              }), u2 = t3.map(function(t4) {
                return a2 ? (t4 / 17).toString(16) : t4.toString(16).padStart(2, "0");
              }).join("");
              return "#" + u2;
            } }, keyword: { type: "custom", test: function(t3) {
              return /^[a-z]+$/i.test(t3);
            }, parse: function(t3) {
              var e3 = { spaceId: "srgb", coords: null, alpha: 1 };
              if ("transparent" === (t3 = t3.toLowerCase()) ? (e3.coords = Sn.black, e3.alpha = 0) : e3.coords = Sn[t3], e3.coords) return e3;
            } } } }), _n = new Pe({ id: "p3", cssId: "display-p3", name: "P3", base: mn, fromBase: xn.fromBase, toBase: xn.toBase });
            if (ve.display_space = xn, "undefined" != typeof CSS && CSS.supports) for (var En = 0, jn = [Ge, vn, _n]; En < jn.length; En++) {
              var kn = jn[En], Cn = kn.getMinCoords(), An = yn({ space: kn, coords: Cn, alpha: 1 });
              if (CSS.supports("color", An)) {
                ve.display_space = kn;
                break;
              }
            }
            function Pn(t3) {
              var e3 = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : {}, r2 = e3.space, n2 = void 0 === r2 ? ve.display_space : r2, o2 = At(e3, Et), i2 = yn(t3 = je(t3), o2);
              if ("undefined" == typeof CSS || CSS.supports("color", i2) || !ve.display_space) (i2 = new String(i2)).color = t3;
              else {
                var a2 = t3;
                if ((t3.coords.some(re) || re(t3.alpha)) && !(null != dn ? dn : dn = CSS.supports("color", "hsl(none 50% 50%)")) && ((a2 = ir(t3)).coords = a2.coords.map(ne), a2.alpha = ne(a2.alpha), i2 = yn(a2, o2), CSS.supports("color", i2))) return (i2 = new String(i2)).color = a2, i2;
                a2 = hn(a2, n2), (i2 = new String(yn(a2, o2))).color = a2;
              }
              return i2;
            }
            function Tn(t3, e3) {
              return re(t3) || re(e3) ? t3 === e3 ? null : 0 : t3 - e3;
            }
            function Rn(t3) {
              return Be(t3, [Ae, "y"]);
            }
            function Bn(t3, e3) {
              De(t3, [Ae, "y"], e3);
            }
            var In = Object.freeze({ __proto__: null, getLuminance: Rn, register: function(t3) {
              Object.defineProperty(t3.prototype, "luminance", { get: function() {
                return Rn(this);
              }, set: function(t4) {
                Bn(this, t4);
              } });
            }, setLuminance: Bn });
            function Dn(t3) {
              return t3 >= 0.022 ? t3 : t3 + Math.pow(0.022 - t3, 1.414);
            }
            function Ln(t3) {
              var e3 = t3 < 0 ? -1 : 1, r2 = Math.abs(t3);
              return e3 * Math.pow(r2, 2.4);
            }
            var Fn = 216 / 24389, Nn = 24 / 116, zn = 24389 / 27, Wn = Se.D65, Gn = new ke({ id: "lab-d65", name: "Lab D65", coords: { l: { refRange: [0, 100], name: "Lightness" }, a: { refRange: [-125, 125] }, b: { refRange: [-125, 125] } }, white: Wn, base: Ae, fromBase: function(t3) {
              var e3 = t3.map(function(t4, e4) {
                return t4 / Wn[e4];
              }), r2 = e3.map(function(t4) {
                return t4 > Fn ? Math.cbrt(t4) : (zn * t4 + 16) / 116;
              });
              return [116 * r2[1] - 16, 500 * (r2[0] - r2[1]), 200 * (r2[1] - r2[2])];
            }, toBase: function(t3) {
              var e3 = [];
              return e3[1] = (t3[0] + 16) / 116, e3[0] = t3[1] / 500 + e3[1], e3[2] = e3[1] - t3[2] / 200, [e3[0] > Nn ? Math.pow(e3[0], 3) : (116 * e3[0] - 16) / zn, t3[0] > 8 ? Math.pow((t3[0] + 16) / 116, 3) : t3[0] / zn, e3[2] > Nn ? Math.pow(e3[2], 3) : (116 * e3[2] - 16) / zn].map(function(t4, e4) {
                return t4 * Wn[e4];
              });
            }, formats: { "lab-d65": { coords: ["<number> | <percentage>", "<number> | <percentage>", "<number> | <percentage>"] } } }), Hn = 0.5 * Math.pow(5, 0.5) + 0.5, qn = Object.freeze({ __proto__: null, contrastAPCA: function(t3, e3) {
              var r2, n2, o2, i2;
              e3 = je(e3), t3 = je(t3);
              var a2 = (e3 = hn(e3, "srgb")).coords.map(function(t4) {
                return re(t4) ? 0 : t4;
              }), u2 = Lt(a2, 3);
              n2 = u2[0], o2 = u2[1], i2 = u2[2];
              var c2 = 0.2126729 * Ln(n2) + 0.7151522 * Ln(o2) + 0.072175 * Ln(i2), s2 = (t3 = hn(t3, "srgb")).coords.map(function(t4) {
                return re(t4) ? 0 : t4;
              }), l2 = Lt(s2, 3);
              n2 = l2[0], o2 = l2[1], i2 = l2[2];
              var f2 = 0.2126729 * Ln(n2) + 0.7151522 * Ln(o2) + 0.072175 * Ln(i2), p2 = Dn(c2), h2 = Dn(f2), y2 = h2 > p2;
              return r2 = Math.abs(h2 - p2) < 5e-4 ? 0 : y2 ? 1.14 * (Math.pow(h2, 0.56) - Math.pow(p2, 0.57)) : 1.14 * (Math.pow(h2, 0.65) - Math.pow(p2, 0.62)), 100 * (Math.abs(r2) < 0.1 ? 0 : r2 > 0 ? r2 - 0.027 : r2 + 0.027);
            }, contrastDeltaPhi: function(t3, e3) {
              t3 = je(t3), e3 = je(e3);
              var r2 = Be(t3, [Gn, "l"]), n2 = Be(e3, [Gn, "l"]), o2 = Math.abs(Math.pow(r2, Hn) - Math.pow(n2, Hn)), i2 = Math.pow(o2, 1 / Hn) * Math.SQRT2 - 40;
              return i2 < 7.5 ? 0 : i2;
            }, contrastLstar: function(t3, e3) {
              t3 = je(t3), e3 = je(e3);
              var r2 = Be(t3, [Ge, "l"]), n2 = Be(e3, [Ge, "l"]);
              return Math.abs(r2 - n2);
            }, contrastMichelson: function(t3, e3) {
              t3 = je(t3), e3 = je(e3);
              var r2 = Math.max(Rn(t3), 0), n2 = Math.max(Rn(e3), 0);
              if (n2 > r2) {
                var o2 = [n2, r2];
                r2 = o2[0], n2 = o2[1];
              }
              var i2 = r2 + n2;
              return 0 === i2 ? 0 : (r2 - n2) / i2;
            }, contrastWCAG21: function(t3, e3) {
              t3 = je(t3), e3 = je(e3);
              var r2 = Math.max(Rn(t3), 0), n2 = Math.max(Rn(e3), 0);
              if (n2 > r2) {
                var o2 = [n2, r2];
                r2 = o2[0], n2 = o2[1];
              }
              return (r2 + 0.05) / (n2 + 0.05);
            }, contrastWeber: function(t3, e3) {
              t3 = je(t3), e3 = je(e3);
              var r2 = Math.max(Rn(t3), 0), n2 = Math.max(Rn(e3), 0);
              if (n2 > r2) {
                var o2 = [n2, r2];
                r2 = o2[0], n2 = o2[1];
              }
              return 0 === n2 ? 5e4 : (r2 - n2) / n2;
            } });
            function $n(t3) {
              var e3 = Lt(Re(t3, Ae), 3), r2 = e3[0], n2 = e3[1], o2 = r2 + 15 * n2 + 3 * e3[2];
              return [4 * r2 / o2, 9 * n2 / o2];
            }
            function Yn(t3) {
              var e3 = Lt(Re(t3, Ae), 3), r2 = e3[0], n2 = e3[1], o2 = r2 + n2 + e3[2];
              return [r2 / o2, n2 / o2];
            }
            var Un = Object.freeze({ __proto__: null, register: function(t3) {
              Object.defineProperty(t3.prototype, "uv", { get: function() {
                return $n(this);
              } }), Object.defineProperty(t3.prototype, "xy", { get: function() {
                return Yn(this);
              } });
            }, uv: $n, xy: Yn });
            function Jn(t3, e3) {
              var r2 = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : {};
              Zt(r2) && (r2 = { method: r2 });
              var n2 = r2, o2 = n2.method, i2 = void 0 === o2 ? ve.deltaE : o2, a2 = At(n2, kt);
              for (var u2 in sn) if ("deltae" + i2.toLowerCase() === u2.toLowerCase()) return sn[u2](t3, e3, a2);
              throw new TypeError("Unknown deltaE method: ".concat(i2));
            }
            function Vn(t3) {
              var e3 = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : 0.25;
              return De(t3, [ke.get("oklch", "lch"), "l"], function(t4) {
                return t4 * (1 + e3);
              });
            }
            function Xn(t3) {
              var e3 = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : 0.25;
              return De(t3, [ke.get("oklch", "lch"), "l"], function(t4) {
                return t4 * (1 - e3);
              });
            }
            Vn.returns = "color", Xn.returns = "color";
            var Kn = Object.freeze({ __proto__: null, darken: Xn, lighten: Vn });
            function Qn(t3, e3, r2) {
              var n2 = arguments.length > 3 && void 0 !== arguments[3] ? arguments[3] : {}, o2 = [je(t3), je(e3)];
              if (t3 = o2[0], e3 = o2[1], "object" === te(r2)) {
                var i2 = [0.5, r2];
                r2 = i2[0], n2 = i2[1];
              }
              return to(t3, e3, n2)(null != r2 ? r2 : 0.5);
            }
            function Zn(t3, e3) {
              var r2, n2 = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : {};
              if (eo(t3)) {
                n2 = e3;
                var o2 = Lt((r2 = t3).rangeArgs.colors, 2);
                t3 = o2[0], e3 = o2[1];
              }
              var i2 = n2, a2 = i2.maxDeltaE, u2 = i2.deltaEMethod, c2 = i2.steps, s2 = void 0 === c2 ? 2 : c2, l2 = i2.maxSteps, f2 = void 0 === l2 ? 1e3 : l2, p2 = At(i2, Ct);
              if (!r2) {
                var h2 = [je(t3), je(e3)];
                r2 = to(t3 = h2[0], e3 = h2[1], p2);
              }
              var y2 = Jn(t3, e3), d2 = a2 > 0 ? Math.max(s2, Math.ceil(y2 / a2) + 1) : s2, g2 = [];
              if (void 0 !== f2 && (d2 = Math.min(d2, f2)), 1 === d2) g2 = [{ p: 0.5, color: r2(0.5) }];
              else {
                var v2 = 1 / (d2 - 1);
                g2 = Array.from({ length: d2 }, function(t4, e4) {
                  var n3 = e4 * v2;
                  return { p: n3, color: r2(n3) };
                });
              }
              if (a2 > 0) for (var m2 = g2.reduce(function(t4, e4, r3) {
                if (0 === r3) return 0;
                var n3 = Jn(e4.color, g2[r3 - 1].color, u2);
                return Math.max(t4, n3);
              }, 0); m2 > a2; ) {
                m2 = 0;
                for (var b2 = 1; b2 < g2.length && g2.length < f2; b2++) {
                  var w2 = g2[b2 - 1], S2 = g2[b2], O2 = (S2.p + w2.p) / 2, M2 = r2(O2);
                  m2 = Math.max(m2, Jn(M2, w2.color), Jn(M2, S2.color)), g2.splice(b2, 0, { p: O2, color: r2(O2) }), b2++;
                }
              }
              return g2 = g2.map(function(t4) {
                return t4.color;
              }), g2;
            }
            function to(t3, e3) {
              var r2 = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : {};
              if (eo(t3)) {
                var n2 = t3, o2 = e3;
                return to.apply(void 0, Tt(n2.rangeArgs.colors).concat([Bt(Bt({}, n2.rangeArgs.options), o2)]));
              }
              var i2 = r2.space, a2 = r2.outputSpace, u2 = r2.progression, c2 = r2.premultiplied;
              t3 = je(t3), e3 = je(e3), t3 = ir(t3), e3 = ir(e3);
              var s2 = { colors: [t3, e3], options: r2 };
              if (i2 = i2 ? ke.get(i2) : ke.registry[ve.interpolationSpace] || t3.space, a2 = a2 ? ke.get(a2) : i2, t3 = hn(t3, i2), e3 = hn(e3, i2), t3 = fn(t3), e3 = fn(e3), i2.coords.h && "angle" === i2.coords.h.type) {
                var l2 = r2.hue = r2.hue || "shorter", f2 = [i2, "h"], p2 = [Be(t3, f2), Be(e3, f2)], h2 = p2[0], y2 = p2[1];
                re(h2) && !re(y2) ? h2 = y2 : re(y2) && !re(h2) && (y2 = h2);
                var d2 = Lt(qe(l2, [h2, y2]), 2);
                h2 = d2[0], y2 = d2[1], De(t3, f2, h2), De(e3, f2, y2);
              }
              return c2 && (t3.coords = t3.coords.map(function(e4) {
                return e4 * t3.alpha;
              }), e3.coords = e3.coords.map(function(t4) {
                return t4 * e3.alpha;
              })), Object.assign(function(r3) {
                r3 = u2 ? u2(r3) : r3;
                var n3 = t3.coords.map(function(t4, n4) {
                  return ie(t4, e3.coords[n4], r3);
                }), o3 = ie(t3.alpha, e3.alpha, r3), s3 = { space: i2, coords: n3, alpha: o3 };
                return c2 && (s3.coords = s3.coords.map(function(t4) {
                  return t4 / o3;
                })), a2 !== i2 && (s3 = hn(s3, a2)), s3;
              }, { rangeArgs: s2 });
            }
            function eo(t3) {
              return "function" === te(t3) && !!t3.rangeArgs;
            }
            ve.interpolationSpace = "lab";
            var ro = Object.freeze({ __proto__: null, isRange: eo, mix: Qn, range: to, register: function(t3) {
              t3.defineFunction("mix", Qn, { returns: "color" }), t3.defineFunction("range", to, { returns: "function<color>" }), t3.defineFunction("steps", Zn, { returns: "array<color>" });
            }, steps: Zn }), no = new ke({ id: "hsl", name: "HSL", coords: { h: { refRange: [0, 360], type: "angle", name: "Hue" }, s: { range: [0, 100], name: "Saturation" }, l: { range: [0, 100], name: "Lightness" } }, base: xn, fromBase: function(t3) {
              var e3 = Math.max.apply(Math, Tt(t3)), r2 = Math.min.apply(Math, Tt(t3)), n2 = Lt(t3, 3), o2 = n2[0], i2 = n2[1], a2 = n2[2], u2 = null, c2 = 0, s2 = (r2 + e3) / 2, l2 = e3 - r2;
              if (0 !== l2) {
                switch (c2 = 0 === s2 || 1 === s2 ? 0 : (e3 - s2) / Math.min(s2, 1 - s2), e3) {
                  case o2:
                    u2 = (i2 - a2) / l2 + (i2 < a2 ? 6 : 0);
                    break;
                  case i2:
                    u2 = (a2 - o2) / l2 + 2;
                    break;
                  case a2:
                    u2 = (o2 - i2) / l2 + 4;
                }
                u2 *= 60;
              }
              return c2 < 0 && (u2 += 180, c2 = Math.abs(c2)), u2 >= 360 && (u2 -= 360), [u2, 100 * c2, 100 * s2];
            }, toBase: function(t3) {
              var e3 = Lt(t3, 3), r2 = e3[0], n2 = e3[1], o2 = e3[2];
              function i2(t4) {
                var e4 = (t4 + r2 / 30) % 12, i3 = n2 * Math.min(o2, 1 - o2);
                return o2 - i3 * Math.max(-1, Math.min(e4 - 3, 9 - e4, 1));
              }
              return (r2 %= 360) < 0 && (r2 += 360), n2 /= 100, o2 /= 100, [i2(0), i2(8), i2(4)];
            }, formats: { hsl: { coords: ["<number> | <angle>", "<percentage> | <number>", "<percentage> | <number>"] }, hsla: { coords: ["<number> | <angle>", "<percentage> | <number>", "<percentage> | <number>"], commas: true, alpha: true } } }), oo = new ke({ id: "hsv", name: "HSV", coords: { h: { refRange: [0, 360], type: "angle", name: "Hue" }, s: { range: [0, 100], name: "Saturation" }, v: { range: [0, 100], name: "Value" } }, base: xn, fromBase: function(t3) {
              var e3 = Math.max.apply(Math, Tt(t3)), r2 = Math.min.apply(Math, Tt(t3)), n2 = Lt(t3, 3), o2 = n2[0], i2 = n2[1], a2 = n2[2], u2 = null, c2 = 0, s2 = e3, l2 = e3 - r2;
              if (0 !== l2) {
                switch (e3) {
                  case o2:
                    u2 = (i2 - a2) / l2 + (i2 < a2 ? 6 : 0);
                    break;
                  case i2:
                    u2 = (a2 - o2) / l2 + 2;
                    break;
                  case a2:
                    u2 = (o2 - i2) / l2 + 4;
                }
                u2 *= 60;
              }
              return s2 && (c2 = l2 / s2), u2 >= 360 && (u2 -= 360), [u2, 100 * c2, 100 * s2];
            }, toBase: function(t3) {
              var e3 = Lt(t3, 3), r2 = e3[0], n2 = e3[1], o2 = e3[2];
              function i2(t4) {
                var e4 = (t4 + r2 / 60) % 6;
                return o2 - o2 * n2 * Math.max(0, Math.min(e4, 4 - e4, 1));
              }
              return (r2 %= 360) < 0 && (r2 += 360), n2 /= 100, o2 /= 100, [i2(5), i2(3), i2(1)];
            }, formats: { color: { id: "--hsv", coords: ["<number> | <angle>", "<percentage> | <number>", "<percentage> | <number>"] } } }), io = new ke({ id: "hwb", name: "HWB", coords: { h: { refRange: [0, 360], type: "angle", name: "Hue" }, w: { range: [0, 100], name: "Whiteness" }, b: { range: [0, 100], name: "Blackness" } }, base: oo, fromBase: function(t3) {
              var e3 = Lt(t3, 3), r2 = e3[0], n2 = e3[1], o2 = e3[2];
              return [r2, o2 * (100 - n2) / 100, 100 - o2];
            }, toBase: function(t3) {
              var e3 = Lt(t3, 3), r2 = e3[0], n2 = e3[1], o2 = e3[2], i2 = (n2 /= 100) + (o2 /= 100);
              if (i2 >= 1) return [r2, 0, n2 / i2 * 100];
              var a2 = 1 - o2;
              return [r2, 100 * (0 === a2 ? 0 : 1 - n2 / a2), 100 * a2];
            }, formats: { hwb: { coords: ["<number> | <angle>", "<percentage> | <number>", "<percentage> | <number>"] } } }), ao = new Pe({ id: "a98rgb-linear", cssId: "--a98-rgb-linear", name: "Linear Adobe\xAE 98 RGB compatible", white: "D65", toXYZ_M: [[0.5766690429101305, 0.1855582379065463, 0.1882286462349947], [0.29734497525053605, 0.6273635662554661, 0.07529145849399788], [0.02703136138641234, 0.07068885253582723, 0.9913375368376388]], fromXYZ_M: [[2.0415879038107465, -0.5650069742788596, -0.34473135077832956], [-0.9692436362808795, 1.8759675015077202, 0.04155505740717557], [0.013444280632031142, -0.11836239223101838, 1.0151749943912054]] }), uo = new Pe({ id: "a98rgb", cssId: "a98-rgb", name: "Adobe\xAE 98 RGB compatible", base: ao, toBase: function(t3) {
              return t3.map(function(t4) {
                return Math.pow(Math.abs(t4), 563 / 256) * Math.sign(t4);
              });
            }, fromBase: function(t3) {
              return t3.map(function(t4) {
                return Math.pow(Math.abs(t4), 256 / 563) * Math.sign(t4);
              });
            } }), co = new Pe({ id: "prophoto-linear", cssId: "--prophoto-rgb-linear", name: "Linear ProPhoto", white: "D50", base: Le, toXYZ_M: [[0.7977666449006423, 0.13518129740053308, 0.0313477341283922], [0.2880748288194013, 0.711835234241873, 8993693872564e-17], [0, 0, 0.8251046025104602]], fromXYZ_M: [[1.3457868816471583, -0.25557208737979464, -0.05110186497554526], [-0.5446307051249019, 1.5082477428451468, 0.02052744743642139], [0, 0, 1.2119675456389452]] }), so = 1 / 512, lo = new Pe({ id: "prophoto", cssId: "prophoto-rgb", name: "ProPhoto", base: co, toBase: function(t3) {
              return t3.map(function(t4) {
                var e3 = t4 < 0 ? -1 : 1, r2 = t4 * e3;
                return r2 < 0.03125 ? t4 / 16 : e3 * Math.pow(r2, 1.8);
              });
            }, fromBase: function(t3) {
              return t3.map(function(t4) {
                var e3 = t4 < 0 ? -1 : 1, r2 = t4 * e3;
                return r2 >= so ? e3 * Math.pow(r2, 1 / 1.8) : 16 * t4;
              });
            } }), fo = 1.09929682680944, po = 0.018053968510807, ho = new Pe({ id: "--rec2020-oetf", name: "REC.2020_Scene_Referred", base: gn, referred: "scene", toBase: function(t3) {
              return t3.map(function(t4) {
                var e3 = t4 < 0 ? -1 : 1, r2 = t4 * e3;
                return r2 < 4.5 * po ? t4 / 4.5 : e3 * Math.pow((r2 + fo - 1) / fo, 1 / 0.45);
              });
            }, fromBase: function(t3) {
              return t3.map(function(t4) {
                var e3 = t4 < 0 ? -1 : 1, r2 = t4 * e3;
                return r2 >= po ? e3 * (fo * Math.pow(r2, 0.45) - (fo - 1)) : 4.5 * t4;
              });
            } }), yo = new ke({ id: "oklch", name: "OkLCh", coords: { l: { refRange: [0, 1], name: "Lightness" }, c: { refRange: [0, 0.4], name: "Chroma" }, h: { refRange: [0, 360], type: "angle", name: "Hue" } }, white: "D65", base: rr, fromBase: $e.fromBase, toBase: $e.toBase, formats: { oklch: { coords: ["<percentage> | <number>", "<number> | <percentage>", "<number> | <angle>"] } } }), go = 2 * Math.PI, vo = [[4.076741636075958, -3.307711539258063, 0.2309699031821043], [-1.2684379732850315, 2.609757349287688, -0.341319376002657], [-0.0041960761386756, -0.7034186179359362, 1.7076146940746117]], mo = [[[-1.8817031, -0.80936501], [1.19086277, 1.76576728, 0.59662641, 0.75515197, 0.56771245]], [[1.8144408, -1.19445267], [0.73956515, -0.45954404, 0.08285427, 0.12541073, -0.14503204]], [[0.13110758, 1.81333971], [1.35733652, -915799e-8, -1.1513021, -0.50559606, 692167e-8]]], bo = Number.MAX_VALUE, wo = 0.206, So = (1 + wo) / 1.03;
            function Oo(t3, e3) {
              var r2 = t3.length;
              if (r2 !== e3.length) throw new Error("Vectors of size ".concat(r2, " and ").concat(e3.length, " are not aligned"));
              var n2 = 0;
              return t3.forEach(function(t4, r3) {
                n2 += t4 * e3[r3];
              }), n2;
            }
            function Mo(t3) {
              return 0.5 * (So * t3 - wo + Math.sqrt((So * t3 - wo) * (So * t3 - wo) + 0.12 * So * t3));
            }
            function xo(t3) {
              return (Math.pow(t3, 2) + wo * t3) / (So * (t3 + 0.03));
            }
            function _o(t3) {
              var e3 = Lt(t3, 2), r2 = e3[0], n2 = e3[1];
              return [n2 / r2, n2 / (1 - r2)];
            }
            function Eo(t3, e3) {
              var r2 = Qt(t3, er);
              return r2[0] = Math.pow(r2[0], 3), r2[1] = Math.pow(r2[1], 3), r2[2] = Math.pow(r2[2], 3), Qt(r2, e3, r2);
            }
            function jo(t3, e3, r2, n2) {
              var o2 = function(t4, e4, r3, n3) {
                var o3, i3, a3, u2, c2, s2, l2, f2;
                if (Oo(n3[0][0], [t4, e4]) > 1) {
                  var p2 = Lt(n3[0][1], 5);
                  o3 = p2[0], i3 = p2[1], a3 = p2[2], u2 = p2[3], c2 = p2[4];
                  var h2 = Lt(r3[0], 3);
                  s2 = h2[0], l2 = h2[1], f2 = h2[2];
                } else if (Oo(n3[1][0], [t4, e4]) > 1) {
                  var y2 = Lt(n3[1][1], 5);
                  o3 = y2[0], i3 = y2[1], a3 = y2[2], u2 = y2[3], c2 = y2[4];
                  var d2 = Lt(r3[1], 3);
                  s2 = d2[0], l2 = d2[1], f2 = d2[2];
                } else {
                  var g2 = Lt(n3[2][1], 5);
                  o3 = g2[0], i3 = g2[1], a3 = g2[2], u2 = g2[3], c2 = g2[4];
                  var v2 = Lt(r3[2], 3);
                  s2 = v2[0], l2 = v2[1], f2 = v2[2];
                }
                var m2 = o3 + i3 * t4 + a3 * e4 + u2 * Math.pow(t4, 2) + c2 * t4 * e4, b2 = Oo(er[0].slice(1), [t4, e4]), w2 = Oo(er[1].slice(1), [t4, e4]), S2 = Oo(er[2].slice(1), [t4, e4]), O2 = 1 + m2 * b2, M2 = 1 + m2 * w2, x2 = 1 + m2 * S2, _2 = s2 * Math.pow(O2, 3) + l2 * Math.pow(M2, 3) + f2 * Math.pow(x2, 3), E2 = s2 * (3 * b2 * Math.pow(O2, 2)) + l2 * (3 * w2 * Math.pow(M2, 2)) + f2 * (3 * S2 * Math.pow(x2, 2)), j2 = s2 * (6 * Math.pow(b2, 2) * O2) + l2 * (6 * Math.pow(w2, 2) * M2) + f2 * (6 * Math.pow(S2, 2) * x2);
                return m2 -= _2 * E2 / (Math.pow(E2, 2) - 0.5 * _2 * j2);
              }(t3, e3, r2, n2), i2 = Eo([1, o2 * t3, o2 * e3], r2), a2 = le(1 / Math.max.apply(Math, Tt(i2)), 1 / 3);
              return [a2, a2 * o2];
            }
            function ko(t3, e3, r2) {
              var n2 = Lt(t3, 3), o2 = n2[0], i2 = n2[1], a2 = n2[2], u2 = jo(i2, a2, e3, r2), c2 = function(t4, e4, r3, n3, o3, i3, a3, u3) {
                var c3;
                if (void 0 === u3 && (u3 = jo(t4, e4, i3, a3)), (r3 - o3) * u3[1] - 1 * (u3[0] - o3) <= 0) c3 = u3[1] * o3 / (1 * u3[0] + u3[1] * (o3 - r3));
                else {
                  c3 = u3[1] * (o3 - 1) / (1 * (u3[0] - 1) + u3[1] * (o3 - r3));
                  var s3 = r3 - o3, l3 = Oo(er[0].slice(1), [t4, e4]), f3 = Oo(er[1].slice(1), [t4, e4]), p3 = Oo(er[2].slice(1), [t4, e4]), h3 = s3 + 1 * l3, y3 = s3 + 1 * f3, d2 = s3 + 1 * p3, g2 = o3 * (1 - c3) + c3 * r3, v2 = 1 * c3, m2 = g2 + v2 * l3, b2 = g2 + v2 * f3, w2 = g2 + v2 * p3, S2 = Math.pow(m2, 3), O2 = Math.pow(b2, 3), M2 = Math.pow(w2, 3), x2 = 3 * h3 * Math.pow(m2, 2), _2 = 3 * y3 * Math.pow(b2, 2), E2 = 3 * d2 * Math.pow(w2, 2), j2 = 6 * Math.pow(h3, 2) * m2, k2 = 6 * Math.pow(y3, 2) * b2, C2 = 6 * Math.pow(d2, 2) * w2, A2 = Oo(i3[0], [S2, O2, M2]) - 1, P2 = Oo(i3[0], [x2, _2, E2]), T2 = P2 / (P2 * P2 - 0.5 * A2 * Oo(i3[0], [j2, k2, C2])), R2 = -A2 * T2, B2 = Oo(i3[1], [S2, O2, M2]) - 1, I2 = Oo(i3[1], [x2, _2, E2]), D2 = I2 / (I2 * I2 - 0.5 * B2 * Oo(i3[1], [j2, k2, C2])), L2 = -B2 * D2, F2 = Oo(i3[2], [S2, O2, M2]) - 1, N2 = Oo(i3[2], [x2, _2, E2]), z2 = N2 / (N2 * N2 - 0.5 * F2 * Oo(i3[2], [j2, k2, C2])), W2 = -F2 * z2;
                  R2 = T2 >= 0 ? R2 : bo, L2 = D2 >= 0 ? L2 : bo, W2 = z2 >= 0 ? W2 : bo, c3 += Math.min(R2, Math.min(L2, W2));
                }
                return c3;
              }(i2, a2, o2, 0, o2, e3, r2, u2), s2 = _o(u2), l2 = c2 / Math.min(o2 * s2[0], (1 - o2) * s2[1]), f2 = function(t4, e4) {
                return [0.11516993 + 1 / (7.4477897 + 4.1590124 * e4 + t4 * (1.75198401 * e4 - 2.19557347 + t4 * (-2.13704948 - 10.02301043 * e4 + t4 * (5.38770819 * e4 - 4.24894561 + 4.69891013 * t4)))), 0.11239642 + 1 / (1.6132032 - 0.68124379 * e4 + t4 * (0.40370612 + 0.90148123 * e4 + t4 * (0.6122399 * e4 - 0.27087943 + t4 * (299215e-8 - 0.45399568 * e4 - 0.14661872 * t4))))];
              }(i2, a2), p2 = o2 * f2[0], h2 = (1 - o2) * f2[1], y2 = 0.9 * l2 * Math.sqrt(Math.sqrt(1 / (1 / Math.pow(p2, 4) + 1 / Math.pow(h2, 4))));
              return p2 = 0.4 * o2, h2 = 0.8 * (1 - o2), [Math.sqrt(1 / (1 / Math.pow(p2, 2) + 1 / Math.pow(h2, 2))), y2, c2];
            }
            var Co = new ke({ id: "okhsl", name: "Okhsl", coords: { h: { refRange: [0, 360], type: "angle", name: "Hue" }, s: { range: [0, 1], name: "Saturation" }, l: { range: [0, 1], name: "Lightness" } }, base: rr, gamutSpace: "self", fromBase: function(t3) {
              return function(t4, e3, r2) {
                var n2 = t4[0], o2 = 0, i2 = Mo(n2), a2 = Math.sqrt(Math.pow(t4[1], 2) + Math.pow(t4[2], 2)), u2 = 0.5 + Math.atan2(-t4[2], -t4[1]) / go;
                if (0 !== i2 && 1 !== i2 && 0 !== a2) {
                  var c2, s2, l2 = Lt(ko([n2, t4[1] / a2, t4[2] / a2], e3, r2), 3), f2 = l2[0], p2 = l2[1], h2 = l2[2];
                  o2 = a2 < p2 ? a2 / ((s2 = 0.8 * f2) + (1 - s2 / p2) * a2) * 0.8 : 0.8 + (a2 - (c2 = p2)) / ((s2 = 0.2 * Math.pow(p2, 2) * Math.pow(1.25, 2) / f2) + (1 - s2 / (h2 - p2)) * (a2 - c2)) * 0.2;
                }
                var y2 = Math.abs(o2) < 1e-4;
                return y2 || 0 === i2 || Math.abs(1 - i2) < 1e-7 ? (u2 = null, y2 || (o2 = 0)) : u2 = He(360 * u2), [u2, o2, i2];
              }(t3, vo, mo);
            }, toBase: function(t3) {
              return function(t4, e3, r2) {
                var n2 = Lt(t4, 3), o2 = n2[0], i2 = n2[1], a2 = xo(n2[2]), u2 = null, c2 = null;
                if (o2 = He(o2) / 360, 0 !== a2 && 1 !== a2 && 0 !== i2) {
                  var s2, l2, f2, p2, h2 = Math.cos(go * o2), y2 = Math.sin(go * o2), d2 = Lt(ko([a2, h2, y2], e3, r2), 3), g2 = d2[0], v2 = d2[1], m2 = d2[2];
                  i2 < 0.8 ? (s2 = 1.25 * i2, l2 = 0, p2 = 1 - (f2 = 0.8 * g2) / v2) : (s2 = 5 * (i2 - 0.8), l2 = v2, p2 = 1 - (f2 = 0.2 * Math.pow(v2, 2) * Math.pow(1.25, 2) / g2) / (m2 - v2));
                  var b2 = l2 + s2 * f2 / (1 - p2 * s2);
                  u2 = b2 * h2, c2 = b2 * y2;
                }
                return [a2, u2, c2];
              }(t3, vo, mo);
            }, formats: { color: { id: "--okhsl", coords: ["<number> | <angle>", "<percentage> | <number>", "<percentage> | <number>"] } } }), Ao = new ke({ id: "oklrab", name: "Oklrab", coords: { l: { refRange: [0, 1], name: "Lightness" }, a: { refRange: [-0.4, 0.4] }, b: { refRange: [-0.4, 0.4] } }, white: "D65", base: rr, fromBase: function(t3) {
              return [Mo(t3[0]), t3[1], t3[2]];
            }, toBase: function(t3) {
              return [xo(t3[0]), t3[1], t3[2]];
            }, formats: { color: { coords: ["<percentage> | <number>", "<number> | <percentage>[-1,1]", "<number> | <percentage>[-1,1]"] } } }), Po = new ke({ id: "oklrch", name: "Oklrch", coords: { l: { refRange: [0, 1], name: "Lightness" }, c: { refRange: [0, 0.4], name: "Chroma" }, h: { refRange: [0, 360], type: "angle", name: "Hue" } }, white: "D65", base: Ao, fromBase: $e.fromBase, toBase: $e.toBase, formats: { color: { coords: ["<percentage> | <number>", "<number> | <percentage>[0,1]", "<number> | <angle>"] } } }), To = new ke({ id: "okhsv", name: "Okhsv", coords: { h: { refRange: [0, 360], type: "angle", name: "Hue" }, s: { range: [0, 1], name: "Saturation" }, v: { range: [0, 1], name: "Value" } }, base: rr, gamutSpace: "self", fromBase: function(t3) {
              return function(t4, e3, r2) {
                var n2 = t4[0], o2 = 0, i2 = Mo(n2), a2 = Math.sqrt(Math.pow(t4[1], 2) + Math.pow(t4[2], 2)), u2 = 0.5 + Math.atan2(-t4[2], -t4[1]) / go;
                if (0 !== n2 && 1 !== n2 && 0 !== a2) {
                  var c2 = t4[1] / a2, s2 = t4[2] / a2, l2 = Lt(_o(jo(c2, s2, e3, r2)), 2), f2 = l2[0], p2 = l2[1], h2 = 1 - 0.5 / f2, y2 = p2 / (a2 + n2 * p2), d2 = y2 * n2, g2 = y2 * a2, v2 = xo(d2), m2 = g2 * v2 / d2, b2 = Lt(Eo([v2, c2 * m2, s2 * m2], e3), 3), w2 = b2[0], S2 = b2[1], O2 = b2[2], M2 = le(1 / Math.max(Math.max(w2, S2), Math.max(O2, 0)), 1 / 3);
                  a2 = (a2 /= M2) * Mo(n2 /= M2) / n2, i2 = (n2 = Mo(n2)) / d2, o2 = (0.5 + p2) * g2 / (0.5 * p2 + p2 * h2 * g2);
                }
                return [u2 = Math.abs(o2) < 1e-4 || 0 === i2 ? null : He(360 * u2), o2, i2];
              }(t3, vo, mo);
            }, toBase: function(t3) {
              return function(t4, e3, r2) {
                var n2 = Lt(t4, 3), o2 = n2[0], i2 = n2[1], a2 = n2[2];
                o2 = He(o2) / 360;
                var u2 = xo(a2), c2 = null, s2 = null;
                if (0 !== u2 && 0 !== i2) {
                  var l2 = Math.cos(go * o2), f2 = Math.sin(go * o2), p2 = Lt(_o(jo(l2, f2, e3, r2)), 2), h2 = p2[0], y2 = p2[1], d2 = 0.5, g2 = 1 - d2 / h2, v2 = 1 - i2 * d2 / (d2 + y2 - y2 * g2 * i2), m2 = i2 * y2 * d2 / (d2 + y2 - y2 * g2 * i2);
                  u2 = a2 * v2;
                  var b2 = a2 * m2, w2 = xo(v2), S2 = m2 * w2 / v2, O2 = xo(u2);
                  b2 = b2 * O2 / u2, u2 = O2;
                  var M2 = Lt(Eo([w2, l2 * S2, f2 * S2], e3), 3), x2 = M2[0], _2 = M2[1], E2 = M2[2], j2 = le(1 / Math.max(Math.max(x2, _2), Math.max(E2, 0)), 1 / 3);
                  u2 *= j2, c2 = (b2 *= j2) * l2, s2 = b2 * f2;
                }
                return [u2, c2, s2];
              }(t3, vo, mo);
            }, formats: { color: { id: "--okhsv", coords: ["<number> | <angle>", "<percentage> | <number>", "<percentage> | <number>"] } } }), Ro = Se.D65, Bo = 216 / 24389, Io = 24389 / 27, Do = Lt($n({ space: Ae, coords: Ro }), 2), Lo = Do[0], Fo = Do[1], No = new ke({ id: "luv", name: "Luv", coords: { l: { refRange: [0, 100], name: "Lightness" }, u: { refRange: [-215, 215] }, v: { refRange: [-215, 215] } }, white: Ro, base: Ae, fromBase: function(t3) {
              var e3 = [ne(t3[0]), ne(t3[1]), ne(t3[2])], r2 = e3[1], n2 = Lt($n({ space: Ae, coords: e3 }), 2), o2 = n2[0], i2 = n2[1];
              if (!Number.isFinite(o2) || !Number.isFinite(i2)) return [0, 0, 0];
              var a2 = r2 <= Bo ? Io * r2 : 116 * Math.cbrt(r2) - 16;
              return [a2, 13 * a2 * (o2 - Lo), 13 * a2 * (i2 - Fo)];
            }, toBase: function(t3) {
              var e3 = Lt(t3, 3), r2 = e3[0], n2 = e3[1], o2 = e3[2];
              if (0 === r2 || re(r2)) return [0, 0, 0];
              n2 = ne(n2), o2 = ne(o2);
              var i2 = n2 / (13 * r2) + Lo, a2 = o2 / (13 * r2) + Fo, u2 = r2 <= 8 ? r2 / Io : Math.pow((r2 + 16) / 116, 3);
              return [u2 * (9 * i2 / (4 * a2)), u2, u2 * ((12 - 3 * i2 - 20 * a2) / (4 * a2))];
            }, formats: { color: { id: "--luv", coords: ["<number> | <percentage>", "<number> | <percentage>", "<number> | <percentage>"] } } }), zo = new ke({ id: "lchuv", name: "LChuv", coords: { l: { refRange: [0, 100], name: "Lightness" }, c: { refRange: [0, 220], name: "Chroma" }, h: { refRange: [0, 360], type: "angle", name: "Hue" } }, base: No, fromBase: $e.fromBase, toBase: $e.toBase, formats: { color: { id: "--lchuv", coords: ["<number> | <percentage>", "<number> | <percentage>", "<number> | <angle>"] } } }), Wo = 216 / 24389, Go = 24389 / 27, Ho = bn[0][0], qo = bn[0][1], $o = bn[0][2], Yo = bn[1][0], Uo = bn[1][1], Jo = bn[1][2], Vo = bn[2][0], Xo = bn[2][1], Ko = bn[2][2];
            function Qo(t3, e3, r2) {
              var n2 = e3 / (Math.sin(r2) - t3 * Math.cos(r2));
              return n2 < 0 ? 1 / 0 : n2;
            }
            function Zo(t3) {
              var e3 = Math.pow(t3 + 16, 3) / 1560896, r2 = e3 > Wo ? e3 : t3 / Go, n2 = r2 * (284517 * Ho - 94839 * $o), o2 = r2 * (838422 * $o + 769860 * qo + 731718 * Ho), i2 = r2 * (632260 * $o - 126452 * qo), a2 = r2 * (284517 * Yo - 94839 * Jo), u2 = r2 * (838422 * Jo + 769860 * Uo + 731718 * Yo), c2 = r2 * (632260 * Jo - 126452 * Uo), s2 = r2 * (284517 * Vo - 94839 * Ko), l2 = r2 * (838422 * Ko + 769860 * Xo + 731718 * Vo), f2 = r2 * (632260 * Ko - 126452 * Xo);
              return { r0s: n2 / i2, r0i: o2 * t3 / i2, r1s: n2 / (i2 + 126452), r1i: (o2 - 769860) * t3 / (i2 + 126452), g0s: a2 / c2, g0i: u2 * t3 / c2, g1s: a2 / (c2 + 126452), g1i: (u2 - 769860) * t3 / (c2 + 126452), b0s: s2 / f2, b0i: l2 * t3 / f2, b1s: s2 / (f2 + 126452), b1i: (l2 - 769860) * t3 / (f2 + 126452) };
            }
            function ti(t3, e3) {
              var r2 = e3 / 360 * Math.PI * 2, n2 = Qo(t3.r0s, t3.r0i, r2), o2 = Qo(t3.r1s, t3.r1i, r2), i2 = Qo(t3.g0s, t3.g0i, r2), a2 = Qo(t3.g1s, t3.g1i, r2), u2 = Qo(t3.b0s, t3.b0i, r2), c2 = Qo(t3.b1s, t3.b1i, r2);
              return Math.min(n2, o2, i2, a2, u2, c2);
            }
            var ei = new ke({ id: "hsluv", name: "HSLuv", coords: { h: { refRange: [0, 360], type: "angle", name: "Hue" }, s: { range: [0, 100], name: "Saturation" }, l: { range: [0, 100], name: "Lightness" } }, base: zo, gamutSpace: xn, fromBase: function(t3) {
              var e3, r2 = [ne(t3[0]), ne(t3[1]), ne(t3[2])], n2 = r2[0], o2 = r2[2];
              return n2 > 99.9999999 ? (e3 = 0, n2 = 100) : n2 < 1e-8 ? (e3 = 0, n2 = 0) : e3 = r2[1] / ti(Zo(n2), o2) * 100, [o2, e3, n2];
            }, toBase: function(t3) {
              var e3, r2 = [ne(t3[0]), ne(t3[1]), ne(t3[2])], n2 = r2[0], o2 = r2[1], i2 = r2[2];
              return i2 > 99.9999999 ? (i2 = 100, e3 = 0) : i2 < 1e-8 ? (i2 = 0, e3 = 0) : e3 = ti(Zo(i2), n2) / 100 * o2, [i2, e3, n2];
            }, formats: { color: { id: "--hsluv", coords: ["<number> | <angle>", "<percentage> | <number>", "<percentage> | <number>"] } } });
            function ri(t3, e3) {
              return Math.abs(e3) / Math.sqrt(Math.pow(t3, 2) + 1);
            }
            function ni(t3) {
              var e3 = ri(t3.r0s, t3.r0i), r2 = ri(t3.r1s, t3.r1i), n2 = ri(t3.g0s, t3.g0i), o2 = ri(t3.g1s, t3.g1i), i2 = ri(t3.b0s, t3.b0i), a2 = ri(t3.b1s, t3.b1i);
              return Math.min(e3, r2, n2, o2, i2, a2);
            }
            bn[0][0], bn[0][1], bn[0][2], bn[1][0], bn[1][1], bn[1][2], bn[2][0], bn[2][1], bn[2][2];
            var oi = new ke({ id: "hpluv", name: "HPLuv", coords: { h: { refRange: [0, 360], type: "angle", name: "Hue" }, s: { range: [0, 100], name: "Saturation" }, l: { range: [0, 100], name: "Lightness" } }, base: zo, gamutSpace: "self", fromBase: function(t3) {
              var e3, r2 = [ne(t3[0]), ne(t3[1]), ne(t3[2])], n2 = r2[0], o2 = r2[2];
              return n2 > 99.9999999 ? (e3 = 0, n2 = 100) : n2 < 1e-8 ? (e3 = 0, n2 = 0) : e3 = r2[1] / ni(Zo(n2)) * 100, [o2, e3, n2];
            }, toBase: function(t3) {
              var e3, r2 = [ne(t3[0]), ne(t3[1]), ne(t3[2])], n2 = r2[0], o2 = r2[1], i2 = r2[2];
              return i2 > 99.9999999 ? (i2 = 100, e3 = 0) : i2 < 1e-8 ? (i2 = 0, e3 = 0) : e3 = ni(Zo(i2)) / 100 * o2, [i2, e3, n2];
            }, formats: { color: { id: "--hpluv", coords: ["<number> | <angle>", "<percentage> | <number>", "<percentage> | <number>"] } } }), ii = new Pe({ id: "rec2100-linear", name: "Linear REC.2100", white: "D65", toBase: gn.toBase, fromBase: gn.fromBase }), ai = 2610 / Math.pow(2, 14), ui = Math.pow(2, 14) / 2610, ci = 2523 / Math.pow(2, 5), si = Math.pow(2, 5) / 2523, li = 3424 / Math.pow(2, 12), fi = 2413 / Math.pow(2, 7), pi = 2392 / Math.pow(2, 7), hi = new Pe({ id: "rec2100pq", cssId: "rec2100-pq", name: "REC.2100-PQ", base: ii, toBase: function(t3) {
              return t3.map(function(t4) {
                return 1e4 * Math.pow(Math.max(Math.pow(t4, si) - li, 0) / (fi - pi * Math.pow(t4, si)), ui) / 203;
              });
            }, fromBase: function(t3) {
              return t3.map(function(t4) {
                var e3 = Math.max(203 * t4 / 1e4, 0), r2 = li + fi * Math.pow(e3, ai), n2 = 1 + pi * Math.pow(e3, ai);
                return Math.pow(r2 / n2, ci);
              });
            } }), yi = 0.17883277, di = 0.28466892, gi = 0.55991073, vi = 3.7743, mi = new Pe({ id: "rec2100hlg", cssId: "rec2100-hlg", name: "REC.2100-HLG", referred: "scene", base: ii, toBase: function(t3) {
              return t3.map(function(t4) {
                return t4 <= 0.5 ? Math.pow(t4, 2) / 3 * vi : (Math.exp((t4 - gi) / yi) + di) / 12 * vi;
              });
            }, fromBase: function(t3) {
              return t3.map(function(t4) {
                return (t4 /= vi) <= 1 / 12 ? le(3 * t4, 0.5) : yi * Math.log(12 * t4 - di) + gi;
              });
            } }), bi = {};
            function wi(t3) {
              var e3 = t3.id;
              t3.toCone_M, t3.fromCone_M, bi[e3] = arguments[0];
            }
            function Si(t3, e3) {
              var r2 = bi[arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : "Bradford"], n2 = Lt(Xt(r2.toCone_M, t3), 3), o2 = n2[0], i2 = n2[1], a2 = n2[2], u2 = Lt(Xt(r2.toCone_M, e3), 3), c2 = Xt([[u2[0] / o2, 0, 0], [0, u2[1] / i2, 0], [0, 0, u2[2] / a2]], r2.toCone_M);
              return Xt(r2.fromCone_M, c2);
            }
            ge.add("chromatic-adaptation-start", function(t3) {
              t3.options.method && (t3.M = Si(t3.W1, t3.W2, t3.options.method));
            }), ge.add("chromatic-adaptation-end", function(t3) {
              t3.M || (t3.M = Si(t3.W1, t3.W2, t3.options.method));
            }), wi({ id: "von Kries", toCone_M: [[0.40024, 0.7076, -0.08081], [-0.2263, 1.16532, 0.0457], [0, 0, 0.91822]], fromCone_M: [[1.8599363874558397, -1.1293816185800916, 0.21989740959619328], [0.3611914362417676, 0.6388124632850422, -6370596838649899e-21], [0, 0, 1.0890636230968613]] }), wi({ id: "Bradford", toCone_M: [[0.8951, 0.2664, -0.1614], [-0.7502, 1.7135, 0.0367], [0.0389, -0.0685, 1.0296]], fromCone_M: [[0.9869929054667121, -0.14705425642099013, 0.15996265166373122], [0.4323052697233945, 0.5183602715367774, 0.049291228212855594], [-0.00852866457517732, 0.04004282165408486, 0.96848669578755]] }), wi({ id: "CAT02", toCone_M: [[0.7328, 0.4296, -0.1624], [-0.7036, 1.6975, 61e-4], [3e-3, 0.0136, 0.9834]], fromCone_M: [[1.0961238208355142, -0.27886900021828726, 0.18274517938277307], [0.4543690419753592, 0.4735331543074117, 0.07209780371722911], [-0.009627608738429355, -0.00569803121611342, 1.0153256399545427]] }), wi({ id: "CAT16", toCone_M: [[0.401288, 0.650173, -0.051461], [-0.250268, 1.204414, 0.045854], [-2079e-6, 0.048952, 0.953127]], fromCone_M: [[1.862067855087233, -1.0112546305316845, 0.14918677544445172], [0.3875265432361372, 0.6214474419314753, -0.008973985167612521], [-0.01584149884933386, -0.03412293802851557, 1.0499644368778496]] }), Object.assign(Se, { A: [1.0985, 1, 0.35585], C: [0.98074, 1, 1.18232], D55: [0.95682, 1, 0.92149], D75: [0.94972, 1, 1.22638], E: [1, 1, 1], F2: [0.99186, 1, 0.67393], F7: [0.95041, 1, 1.08747], F11: [1.00962, 1, 0.6435] }), Se.ACES = [0.32168 / 0.33767, 1, 0.34065 / 0.33767];
            var Oi = new Pe({ id: "acescg", cssId: "--acescg", name: "ACEScg", coords: { r: { range: [0, 65504], name: "Red" }, g: { range: [0, 65504], name: "Green" }, b: { range: [0, 65504], name: "Blue" } }, referred: "scene", white: Se.ACES, toXYZ_M: [[0.6624541811085053, 0.13400420645643313, 0.1561876870049078], [0.27222871678091454, 0.6740817658111484, 0.05368951740793705], [-0.005574649490394108, 0.004060733528982826, 1.0103391003129971]], fromXYZ_M: [[1.6410233796943257, -0.32480329418479, -0.23642469523761225], [-0.6636628587229829, 1.6153315916573379, 0.016756347685530137], [0.011721894328375376, -0.008284441996237409, 0.9883948585390215]] }), Mi = Math.pow(2, -16), xi = -0.35828683, _i = (Math.log2(65504) + 9.72) / 17.52, Ei = new Pe({ id: "acescc", cssId: "--acescc", name: "ACEScc", coords: { r: { range: [xi, _i], name: "Red" }, g: { range: [xi, _i], name: "Green" }, b: { range: [xi, _i], name: "Blue" } }, referred: "scene", base: Oi, toBase: function(t3) {
              return t3.map(function(t4) {
                return t4 <= -0.3013698630136986 ? 2 * (Math.pow(2, 17.52 * t4 - 9.72) - Mi) : t4 < _i ? Math.pow(2, 17.52 * t4 - 9.72) : 65504;
              });
            }, fromBase: function(t3) {
              return t3.map(function(t4) {
                return t4 <= 0 ? (Math.log2(Mi) + 9.72) / 17.52 : t4 < Mi ? (Math.log2(Mi + 0.5 * t4) + 9.72) / 17.52 : (Math.log2(t4) + 9.72) / 17.52;
              });
            } }), ji = Object.freeze({ __proto__: null, A98RGB: uo, A98RGB_Linear: ao, ACEScc: Ei, ACEScg: Oi, CAM16_JMh: Qr, HCT: on, HPLuv: oi, HSL: no, HSLuv: ei, HSV: oo, HWB: io, ICTCP: Dr, JzCzHz: _r, Jzazbz: xr, LCH: $e, LCHuv: zo, Lab: Ge, Lab_D65: Gn, Luv: No, OKLCH: yo, OKLab: rr, OKLrCH: Po, OKLrab: Ao, Okhsl: Co, Okhsv: To, P3: _n, P3_Linear: mn, ProPhoto: lo, ProPhoto_Linear: co, REC_2020: vn, REC_2020_Linear: gn, REC_2020_Scene_Referred: ho, REC_2100_HLG: mi, REC_2100_Linear: ii, REC_2100_PQ: hi, XYZ_ABS_D65: cr, XYZ_D50: Le, XYZ_D65: Ae, sRGB: xn, sRGB_Linear: wn }), ki = function() {
              function t3() {
                var e3, r2, n2, o2, i2 = this;
                Ht(this, t3);
                for (var a2 = arguments.length, u2 = new Array(a2), c2 = 0; c2 < a2; c2++) u2[c2] = arguments[c2];
                if (1 === u2.length) {
                  var s2 = {};
                  "object" === Wt(u2[0]) && Object.getPrototypeOf(u2[0]).constructor === Object && (u2[0] = Bt({}, u2[0])), e3 = je(u2[0], { parseMeta: s2 }), s2.format && (this.parseMeta = s2);
                }
                e3 ? (r2 = e3.space || e3.spaceId, n2 = e3.coords, o2 = e3.alpha) : (r2 = u2[0], n2 = u2[1], o2 = u2[2]), Object.defineProperty(this, "space", { value: ke.get(r2), writable: false, enumerable: true, configurable: true }), this.coords = n2 ? n2.slice() : [0, 0, 0], this.alpha = re(o2) ? o2 : void 0 === o2 ? 1 : ce(0, o2, 1);
                var l2 = function(t4) {
                  Object.defineProperty(i2, t4, { get: function() {
                    return i2.get(t4);
                  }, set: function(e4) {
                    return i2.set(t4, e4);
                  } });
                };
                for (var f2 in this.space.coords) l2(f2);
              }
              return $t(t3, [{ key: "spaceId", get: function() {
                return this.space.id;
              } }, { key: "clone", value: function() {
                return new t3(this.space, this.coords, this.alpha);
              } }, { key: "toJSON", value: function() {
                return { spaceId: this.spaceId, coords: this.coords, alpha: this.alpha };
              } }, { key: "display", value: function() {
                for (var e3 = arguments.length, r2 = new Array(e3), n2 = 0; n2 < e3; n2++) r2[n2] = arguments[n2];
                var o2 = Pn.apply(void 0, [this].concat(r2));
                return o2.color = new t3(o2.color), o2;
              } }], [{ key: "get", value: function(e3) {
                if (he(e3, this)) return e3;
                for (var r2 = arguments.length, n2 = new Array(r2 > 1 ? r2 - 1 : 0), o2 = 1; o2 < r2; o2++) n2[o2 - 1] = arguments[o2];
                return It(t3, [e3].concat(n2));
              } }, { key: "try", value: function(e3, r2) {
                if (he(e3, this)) return e3;
                var n2 = Te(e3, r2);
                return n2 ? new t3(n2) : null;
              } }, { key: "defineFunction", value: function(e3, r2) {
                var n2 = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : r2, o2 = n2.instance, i2 = void 0 === o2 || o2, a2 = n2.returns, u2 = function() {
                  var e4 = r2.apply(void 0, arguments);
                  if ("color" === a2) e4 = t3.get(e4);
                  else if ("function<color>" === a2) {
                    var n3 = e4;
                    e4 = function() {
                      var e5 = n3.apply(void 0, arguments);
                      return t3.get(e5);
                    }, Object.assign(e4, n3);
                  } else "array<color>" === a2 && (e4 = e4.map(function(e5) {
                    return t3.get(e5);
                  }));
                  return e4;
                };
                e3 in t3 || (t3[e3] = u2), i2 && (t3.prototype[e3] = function() {
                  for (var t4 = arguments.length, e4 = new Array(t4), r3 = 0; r3 < t4; r3++) e4[r3] = arguments[r3];
                  return u2.apply(void 0, [this].concat(e4));
                });
              } }, { key: "defineFunctions", value: function(e3) {
                for (var r2 in e3) t3.defineFunction(r2, e3[r2], e3[r2]);
              } }, { key: "extend", value: function(e3) {
                if (e3.register) e3.register(t3);
                else for (var r2 in e3) t3.defineFunction(r2, e3[r2]);
              } }]);
            }();
            ki.defineFunctions({ get: Be, getAll: Re, set: De, setAll: Ie, to: hn, equals: function(t3, e3) {
              return t3 = je(t3), e3 = je(e3), t3.space === e3.space && t3.alpha === e3.alpha && t3.coords.every(function(t4, r2) {
                return t4 === e3.coords[r2];
              });
            }, inGamut: or, toGamut: fn, distance: ar, deltas: function(t3, e3) {
              var r2 = arguments.length > 2 && void 0 !== arguments[2] ? arguments[2] : {}, n2 = r2.space, o2 = r2.hue, i2 = void 0 === o2 ? "shorter" : o2;
              t3 = je(t3), n2 || (n2 = t3.space), n2 = ke.get(n2);
              var a2 = Object.values(n2.coords), u2 = [t3, e3].map(function(t4) {
                return hn(t4, n2);
              }), c2 = Lt(u2, 2), s2 = [t3 = c2[0], e3 = c2[1]].map(function(t4) {
                return t4.coords;
              }), l2 = Lt(s2, 2), f2 = l2[0], p2 = l2[1], h2 = f2.map(function(t4, e4) {
                var r3 = a2[e4], n3 = p2[e4];
                if ("angle" === r3.type) {
                  var o3 = Lt(qe(i2, [t4, n3]), 2);
                  t4 = o3[0], n3 = o3[1];
                }
                return Tn(t4, n3);
              }), y2 = Tn(t3.alpha, e3.alpha);
              return { space: n2, coords: h2, alpha: y2 };
            }, toString: yn }), Object.assign(ki, { util: ye, hooks: ge, WHITES: Se, Space: ke, spaces: ke.registry, parse: xe, defaults: ve });
            for (var Ci = 0, Ai = Object.keys(ji); Ci < Ai.length; Ci++) {
              var Pi = Ai[Ci];
              ke.register(ji[Pi]);
            }
            for (var Ti in ke.registry) Ri(Ti, ke.registry[Ti]);
            function Ri(t3, e3) {
              var r2 = t3.replace(/-/g, "_");
              Object.defineProperty(ki.prototype, r2, { get: function() {
                var r3 = this, n2 = this.getAll(t3);
                if ("undefined" == typeof Proxy) return n2;
                var o2 = new Proxy(n2, { has: function(t4, r4) {
                  try {
                    return ke.resolveCoord([e3, r4]), true;
                  } catch (t5) {
                  }
                  return Reflect.has(t4, r4);
                }, get: function(t4, r4, n3) {
                  if (r4 && "symbol" !== Wt(r4) && !(r4 in t4) && r4 in o2) {
                    var i2 = ke.resolveCoord([e3, r4]).index;
                    if (i2 >= 0) return t4[i2];
                  }
                  return Reflect.get(t4, r4, n3);
                }, set: function(n3, o3, i2, a2) {
                  if (o3 && "symbol" !== Wt(o3) && !(o3 in n3) || Number(o3) >= 0) {
                    var u2 = ke.resolveCoord([e3, o3]).index;
                    if (u2 >= 0) return n3[u2] = i2, r3.setAll(t3, n3), true;
                  }
                  return Reflect.set(n3, o3, i2, a2);
                } });
                return o2;
              }, set: function(e4) {
                this.setAll(t3, e4);
              }, configurable: true, enumerable: true });
            }
            function Bi(t3) {
              return Bi = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, Bi(t3);
            }
            function Ii(t3, e3) {
              return function(t4) {
                if (Array.isArray(t4)) return t4;
              }(t3) || function(t4, e4) {
                var r2 = null == t4 ? null : "undefined" != typeof Symbol && t4[Symbol.iterator] || t4["@@iterator"];
                if (null != r2) {
                  var n2, o2, i2, a2, u2 = [], c2 = true, s2 = false;
                  try {
                    if (i2 = (r2 = r2.call(t4)).next, 0 === e4) {
                      if (Object(r2) !== r2) return;
                      c2 = false;
                    } else for (; !(c2 = (n2 = i2.call(r2)).done) && (u2.push(n2.value), u2.length !== e4); c2 = true) ;
                  } catch (t5) {
                    s2 = true, o2 = t5;
                  } finally {
                    try {
                      if (!c2 && null != r2.return && (a2 = r2.return(), Object(a2) !== a2)) return;
                    } finally {
                      if (s2) throw o2;
                    }
                  }
                  return u2;
                }
              }(t3, e3) || function(t4, e4) {
                if (t4) {
                  if ("string" == typeof t4) return Di(t4, e4);
                  var r2 = {}.toString.call(t4).slice(8, -1);
                  return "Object" === r2 && t4.constructor && (r2 = t4.constructor.name), "Map" === r2 || "Set" === r2 ? Array.from(t4) : "Arguments" === r2 || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(r2) ? Di(t4, e4) : void 0;
                }
              }(t3, e3) || function() {
                throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
              }();
            }
            function Di(t3, e3) {
              (null == e3 || e3 > t3.length) && (e3 = t3.length);
              for (var r2 = 0, n2 = Array(e3); r2 < e3; r2++) n2[r2] = t3[r2];
              return n2;
            }
            function Li(t3, e3) {
              var r2 = Object.keys(t3);
              if (Object.getOwnPropertySymbols) {
                var n2 = Object.getOwnPropertySymbols(t3);
                e3 && (n2 = n2.filter(function(e4) {
                  return Object.getOwnPropertyDescriptor(t3, e4).enumerable;
                })), r2.push.apply(r2, n2);
              }
              return r2;
            }
            function Fi(t3) {
              for (var e3 = 1; e3 < arguments.length; e3++) {
                var r2 = null != arguments[e3] ? arguments[e3] : {};
                e3 % 2 ? Li(Object(r2), true).forEach(function(e4) {
                  Ni(t3, e4, r2[e4]);
                }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(t3, Object.getOwnPropertyDescriptors(r2)) : Li(Object(r2)).forEach(function(e4) {
                  Object.defineProperty(t3, e4, Object.getOwnPropertyDescriptor(r2, e4));
                });
              }
              return t3;
            }
            function Ni(t3, e3, r2) {
              return (e3 = function(t4) {
                var e4 = function(t5) {
                  if ("object" != Bi(t5) || !t5) return t5;
                  var e5 = t5[Symbol.toPrimitive];
                  if (void 0 !== e5) {
                    var r3 = e5.call(t5, "string");
                    if ("object" != Bi(r3)) return r3;
                    throw new TypeError("@@toPrimitive must return a primitive value.");
                  }
                  return String(t5);
                }(t4);
                return "symbol" == Bi(e4) ? e4 : e4 + "";
              }(e3)) in t3 ? Object.defineProperty(t3, e3, { value: r2, enumerable: true, configurable: true, writable: true }) : t3[e3] = r2, t3;
            }
            ge.add("colorspace-init-end", function(t3) {
              var e3;
              Ri(t3.id, t3), null === (e3 = t3.aliases) || void 0 === e3 || e3.forEach(function(e4) {
                Ri(e4, t3);
              });
            }), ki.extend(sn), ki.extend({ deltaE: Jn }), Object.assign(ki, { deltaEMethods: sn }), ki.extend(Kn), ki.extend({ contrast: function(t3, e3, r2) {
              Zt(r2) && (r2 = { algorithm: r2 });
              var n2 = r2 || {}, o2 = n2.algorithm, i2 = At(n2, jt);
              if (!o2) {
                var a2 = Object.keys(qn).map(function(t4) {
                  return t4.replace(/^contrast/, "");
                }).join(", ");
                throw new TypeError("contrast() function needs a contrast algorithm. Please specify one of: ".concat(a2));
              }
              for (var u2 in t3 = je(t3), e3 = je(e3), qn) if ("contrast" + o2.toLowerCase() === u2.toLowerCase()) return qn[u2](t3, e3, i2);
              throw new TypeError("Unknown contrast algorithm: ".concat(o2));
            } }), ki.extend(Un), ki.extend(In), ki.extend(ro), ki.extend(qn);
            var zi = Fi(Fi({}, T), {}, { windowtext: [0, 0, 0], transparent: [255, 255, 255, 0] }), Wi = new RegExp(Object.keys(zi).map(function(t3) {
              return "\\b".concat(t3, "\\b");
            }).join("|"), "ig"), Gi = function(t3) {
              return Ji(t3);
            }, Hi = function(t3) {
              return t3.alpha = t3.a, delete t3.a, qi(t3);
            }, qi = function(t3) {
              if (!t3) return null;
              try {
                if (t3 instanceof ki) return t3;
                if ("string" == typeof t3) return new ki(t3);
                var e3 = t3, r2 = e3.r, n2 = void 0 === r2 ? 0 : r2, o2 = e3.g, i2 = void 0 === o2 ? 0 : o2, a2 = e3.b, u2 = void 0 === a2 ? 0 : a2, c2 = e3.a, s2 = e3.alpha;
                return new ki("srgb", [n2 / 255, i2 / 255, u2 / 255], void 0 === c2 ? void 0 === s2 ? 1 : s2 : c2);
              } catch (e4) {
                return console.log("ignore the invalid color: `".concat(t3, "`, err: ").concat(e4)), null;
              }
            }, $i = function(t3, e3) {
              var r2;
              return (null === (r2 = t3.to(e3)) || void 0 === r2 ? void 0 : r2.coords) || [0, 0, 0];
            }, Yi = function(t3) {
              var e3 = Ii($i(t3, "srgb"), 3);
              return [255 * e3[0], 255 * e3[1], 255 * e3[2], null === t3.alpha ? 1 : t3.alpha];
            }, Ui = function(t3) {
              var e3 = Ii($i(t3, "hsl"), 3);
              return [e3[0], e3[1], e3[2], null === t3.alpha ? 1 : t3.alpha];
            }, Ji = function(t3) {
              var e3 = Ii(Yi(t3), 4);
              return { r: e3[0], g: e3[1], b: e3[2], a: e3[3] };
            }, Vi = function(t3, e3, r2) {
              return new ki("srgb", [t3 / 255, e3 / 255, r2 / 255], arguments.length > 3 && void 0 !== arguments[3] ? arguments[3] : 1);
            }, Xi = function(t3, e3, r2) {
              return new ki("hsl", [t3, e3, r2], arguments.length > 3 && void 0 !== arguments[3] ? arguments[3] : 1);
            }, Ki = function(t3) {
              var e3, r2 = Ii(Yi(t3), 4), n2 = r2[0], o2 = r2[1], i2 = r2[2], a2 = r2[3];
              return a2 >= 1 ? "rgb(".concat(Math.round(n2), ", ").concat(Math.round(o2), ", ").concat(Math.round(i2), ")") : "rgba(".concat(Math.round(n2), ", ").concat(Math.round(o2), ", ").concat(Math.round(i2), ", ").concat((e3 = a2, Math.round(1e3 * e3) / 1e3), ")");
            }, Qi = function(t3) {
              var e3 = Ii(Yi(t3), 4), r2 = e3[0], n2 = e3[1], o2 = e3[2], i2 = e3[3], a2 = function(t4) {
                return Math.round(t4).toString(16).padStart(2, "0");
              }, u2 = "".concat(a2(r2)).concat(a2(n2)).concat(a2(o2));
              return "#".concat(i2 >= 1 ? u2 : "".concat(u2).concat(a2(255 * i2))).toUpperCase();
            }, Zi = function(t3, e3, r2) {
              var n2 = Yi(t3), o2 = Yi(e3), i2 = 2 * r2 - 1, a2 = o2[3] - n2[3], u2 = ((i2 * a2 === -1 ? i2 : (i2 + a2) / (1 + i2 * a2)) + 1) / 2, c2 = 1 - u2;
              return Vi(u2 * o2[0] + c2 * n2[0], u2 * o2[1] + c2 * n2[1], u2 * o2[2] + c2 * n2[2], o2[3] * r2 + n2[3] * (1 - r2));
            }, ta = function(t3) {
              var e3 = function(t4) {
                var e4 = t4 / 255;
                return e4 <= 0.03928 ? e4 / 12.92 : Math.pow((e4 + 0.055) / 1.055, 2.4);
              };
              return 0.2126 * e3(t3[0]) + 0.7152 * e3(t3[1]) + 0.0722 * e3(t3[2]);
            }, ea = function(t3) {
              var e3 = arguments.length > 1 && void 0 !== arguments[1] && arguments[1];
              return t3.replace(O, "").replace(Wi, function(t4) {
                if (!e3 && "transparent" === t4) return t4;
                var r2 = zi[t4.toLowerCase()];
                return "".concat(r2.length > 3 ? "rgba" : "rgb", "(").concat(r2.toString(), ")");
              });
            }, ra = function(t3) {
              var e3 = ea(t3);
              return _.test(e3) ? e3 : "";
            }, na = function(e3) {
              var r2 = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : "normal";
              if ("[object Array]" !== Object.prototype.toString.call(e3)) return null;
              var n2 = e3.filter(function(t3) {
                return !!t3;
              });
              if (n2.length < 1) return null;
              if (1 === n2.length) return qi(n2[0]);
              for (var o2 = qi(n2.shift() || null), i2 = qi(n2.shift() || null); i2; ) {
                if (!o2 && i2) o2 = i2;
                else if (o2 || i2) o2 && i2 && (o2 = "mix" === r2 ? Zi(o2, i2, null === i2.alpha ? 1 : i2.alpha) : Hi(t2[r2](Gi(o2), Gi(i2))));
                else {
                  if (0 === n2.length) break;
                  o2 = qi(n2.shift() || null);
                }
                if (0 === n2.length) break;
                i2 = qi(n2.shift() || null);
              }
              return o2 || null;
            }, oa = function(t3, e3, r2) {
              var n2 = qi(t3);
              if (!n2) return null;
              var o2 = Yi(n2).slice(0, 3), i2 = "[object Array]" === Object.prototype.toString.call(e3) ? na(e3) : qi(e3);
              if (!i2) return null;
              var a2 = Yi(i2).slice(0, 3), u2 = o2.map(function(t4, e4) {
                return Math.round(a2[e4] + (t4 - a2[e4]) / r2);
              });
              return u2.some(function(t4) {
                return t4 < 0 || t4 > 255;
              }) ? n2 : qi("rgba(".concat(u2.join(", "), ", ").concat(r2, ")"));
            }, ia = function(t3) {
              return (299 * t3[0] + 587 * t3[1] + 114 * t3[2]) / 1e3;
            }, aa = function(t3, e3) {
              var r2 = (t3 = Math.max(t3, 0)) / (ia(e3) || 1), n2 = Math.min(255, e3[0] * r2), o2 = Math.min(255, e3[1] * r2), i2 = Math.min(255, e3[2] * r2);
              return 0 === o2 || 255 === n2 || 255 === i2 ? o2 = (1e3 * t3 - 299 * n2 - 114 * i2) / 587 : 0 === n2 ? n2 = (1e3 * t3 - 587 * o2 - 114 * i2) / 299 : 0 !== i2 && 255 !== o2 || (i2 = (1e3 * t3 - 299 * n2 - 587 * o2) / 114), Vi(n2, o2, i2, e3[3] || 1);
            };
            function ua(t3) {
              return ua = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, ua(t3);
            }
            function ca(t3, e3) {
              (null == e3 || e3 > t3.length) && (e3 = t3.length);
              for (var r2 = 0, n2 = Array(e3); r2 < e3; r2++) n2[r2] = t3[r2];
              return n2;
            }
            function sa(t3, e3) {
              var r2 = Object.keys(t3);
              if (Object.getOwnPropertySymbols) {
                var n2 = Object.getOwnPropertySymbols(t3);
                e3 && (n2 = n2.filter(function(e4) {
                  return Object.getOwnPropertyDescriptor(t3, e4).enumerable;
                })), r2.push.apply(r2, n2);
              }
              return r2;
            }
            function la(t3) {
              for (var e3 = 1; e3 < arguments.length; e3++) {
                var r2 = null != arguments[e3] ? arguments[e3] : {};
                e3 % 2 ? sa(Object(r2), true).forEach(function(e4) {
                  fa(t3, e4, r2[e4]);
                }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(t3, Object.getOwnPropertyDescriptors(r2)) : sa(Object(r2)).forEach(function(e4) {
                  Object.defineProperty(t3, e4, Object.getOwnPropertyDescriptor(r2, e4));
                });
              }
              return t3;
            }
            function fa(t3, e3, r2) {
              return (e3 = function(t4) {
                var e4 = function(t5) {
                  if ("object" != ua(t5) || !t5) return t5;
                  var e5 = t5[Symbol.toPrimitive];
                  if (void 0 !== e5) {
                    var r3 = e5.call(t5, "string");
                    if ("object" != ua(r3)) return r3;
                    throw new TypeError("@@toPrimitive must return a primitive value.");
                  }
                  return String(t5);
                }(t4);
                return "symbol" == ua(e4) ? e4 : e4 + "";
              }(e3)) in t3 ? Object.defineProperty(t3, e3, { value: r2, enumerable: true, configurable: true, writable: true }) : t3[e3] = r2, t3;
            }
            var pa = la(la({ hasInit: false }, { begin: null, showFirstPage: null, error: null, mode: "", whitelist: { tagName: ["MPCPS", "IFRAME"], attribute: [] }, needJudgeFirstPage: true, delayBgJudge: false, noEmit: false, container: null, cssSelectorsPrefix: "", defaultLightWebviewColor: "#fff", defaultLightBgColor: "#fff", defaultLightTextColor: "#191919", defaultDarkWebviewColor: "#191919", defaultDarkBgColor: "#191919", defaultDarkTextColor: "rgba(255,255,255,0.6)", getStyle: null, setStyle: null, getClass: null, setClass: null, getAttr: null, setAttr: null }), {}, { set: function(t3, e3, r2) {
              var n2 = e3[r2];
              switch (t3) {
                case "boolean":
                  "boolean" == typeof n2 && (this[r2] = n2);
                  break;
                case "string":
                  "string" == typeof n2 && "" !== n2 && (this[r2] = n2);
                  break;
                case "function":
                  "function" == typeof n2 && (this[r2] = n2);
                  break;
                case "dom":
                  n2 instanceof HTMLElement && (this[r2] = n2);
              }
            }, setDefaultColor: function(t3) {
              this.set("string", t3, "defaultLightWebviewColor"), this.set("string", t3, "defaultDarkWebviewColor");
              var e3 = na([this.defaultLightWebviewColor, t3.defaultLightBgColor || this.defaultLightBgColor]);
              e3 && (this.defaultLightBgColor = Qi(e3));
              var r2 = na([this.defaultDarkWebviewColor, t3.defaultDarkBgColor || this.defaultDarkBgColor]);
              r2 && (this.defaultDarkBgColor = Qi(r2));
              var n2 = na([this.defaultLightWebviewColor, this.defaultLightBgColor, t3.defaultLightTextColor || this.defaultLightTextColor]);
              n2 && (this.defaultLightTextColor = Qi(n2));
              var o2 = na([this.defaultDarkWebviewColor, this.defaultDarkBgColor, t3.defaultDarkTextColor || this.defaultDarkTextColor]);
              o2 && (this.defaultDarkTextColor = Qi(o2));
            }, reset: function() {
              this.hasInit = false, Object.assign(this, { begin: null, showFirstPage: null, error: null, mode: "", whitelist: { tagName: ["MPCPS", "IFRAME"], attribute: [] }, needJudgeFirstPage: true, delayBgJudge: false, noEmit: false, container: null, cssSelectorsPrefix: "", defaultLightWebviewColor: "#fff", defaultLightBgColor: "#fff", defaultLightTextColor: "#191919", defaultDarkWebviewColor: "#191919", defaultDarkBgColor: "#191919", defaultDarkTextColor: "rgba(255,255,255,0.6)", getStyle: null, setStyle: null, getClass: null, setClass: null, getAttr: null, setAttr: null });
            } }), ha = function(t3) {
              return t3.replace(/^[\s\uFEFF\xA0]+|[\s\uFEFF\xA0]+$/g, "");
            }, ya = function(t3, e3) {
              return null === pa.getStyle ? t3.style[e3] : pa.getStyle(t3, e3);
            }, da = function(t3, e3) {
              null === pa.setStyle ? Object.assign(t3.style, e3) : pa.setStyle(t3, e3);
            };
            function ga(t3) {
              var e3, r2 = arguments.length > 1 && void 0 !== arguments[1] && arguments[1], n2 = null === pa.getClass ? (null === (e3 = t3.classList) || void 0 === e3 ? void 0 : e3.toString()) || "" : pa.getClass(t3);
              return r2 ? n2.split(/\s+/) : n2;
            }
            var va = function(t3, e3) {
              return ga(t3, true).filter(function(t4) {
                return t4 && t4 !== e3;
              });
            }, ma = function(t3, e3) {
              null === pa.setClass ? t3.classList.add(e3) : pa.setClass(t3, [].concat(function(t4) {
                return function(t5) {
                  if (Array.isArray(t5)) return ca(t5);
                }(t4) || function(t5) {
                  if ("undefined" != typeof Symbol && null != t5[Symbol.iterator] || null != t5["@@iterator"]) return Array.from(t5);
                }(t4) || function(t5, e4) {
                  if (t5) {
                    if ("string" == typeof t5) return ca(t5, e4);
                    var r2 = {}.toString.call(t5).slice(8, -1);
                    return "Object" === r2 && t5.constructor && (r2 = t5.constructor.name), "Map" === r2 || "Set" === r2 ? Array.from(t5) : "Arguments" === r2 || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(r2) ? ca(t5, e4) : void 0;
                  }
                }(t4) || function() {
                  throw new TypeError("Invalid attempt to spread non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
                }();
              }(va(t3, e3)), [e3]).join(" "));
            }, ba = function(t3, e3) {
              null === pa.setClass ? t3.classList.remove(e3) : pa.setClass(t3, va(t3, e3).join(" "));
            }, wa = function(t3, e3) {
              return null === pa.getAttr ? t3[e3] : pa.getAttr(t3, e3);
            }, Sa = function(t3, e3, r2) {
              null === pa.setAttr ? t3[e3] = r2 : pa.setAttr(t3, e3, r2);
            }, Oa = function(t3, e3) {
              null === pa.setAttr ? delete t3[e3] : pa.setAttr(t3, e3, null);
            }, Ma = pa;
            function xa(t3) {
              return xa = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, xa(t3);
            }
            function _a(t3, e3) {
              for (var r2 = 0; r2 < e3.length; r2++) {
                var n2 = e3[r2];
                n2.enumerable = n2.enumerable || false, n2.configurable = true, "value" in n2 && (n2.writable = true), Object.defineProperty(t3, ja(n2.key), n2);
              }
            }
            function Ea(t3, e3, r2) {
              return e3 && _a(t3.prototype, e3), r2 && _a(t3, r2), Object.defineProperty(t3, "prototype", { writable: false }), t3;
            }
            function ja(t3) {
              var e3 = function(t4) {
                if ("object" != xa(t4) || !t4) return t4;
                var e4 = t4[Symbol.toPrimitive];
                if (void 0 !== e4) {
                  var r2 = e4.call(t4, "string");
                  if ("object" != xa(r2)) return r2;
                  throw new TypeError("@@toPrimitive must return a primitive value.");
                }
                return String(t4);
              }(t3);
              return "symbol" == xa(e3) ? e3 : e3 + "";
            }
            var ka, Ca, Aa, Pa, Ta = Ea(function t3() {
              !function(t4, e3) {
                if (!(t4 instanceof e3)) throw new TypeError("Cannot call a class as a function");
              }(this, t3);
            }), Ra = function(t3) {
              return t3.BEFORE_CONVERT_NODE = "beforeConvertNode", t3.AFTER_CONVERT_TEXT_COLOR = "afterConvertTextColor", t3.AFTER_CONVERT_NODE = "afterConvertNode", t3.BEFORE_CONVERT_NODE_BY_UPDATE_STYLE = "beforeConvertNodeByUpdateStyle", t3.AFTER_CONVERT_TEXT_COLOR_BY_UPDATE_STYLE = "afterConvertTextColorByUpdateStyle", t3.AFTER_CONVERT_NODE_BY_UPDATE_STYLE = "afterConvertNodeByUpdateStyle", t3.BEFORE_CONVERT_NODE_BY_RESET = "beforeConvertNodeByReset", t3.AFTER_CONVERT_TEXT_COLOR_BY_RESET = "afterConvertTextColorByReset", t3.AFTER_CONVERT_NODE_BY_RESET = "afterConvertNodeByReset", t3;
            }({});
            function Ba(t3) {
              return Ba = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, Ba(t3);
            }
            function Ia(t3, e3, r2) {
              return (e3 = Na(e3)) in t3 ? Object.defineProperty(t3, e3, { value: r2, enumerable: true, configurable: true, writable: true }) : t3[e3] = r2, t3;
            }
            function Da(t3, e3) {
              if (!(t3 instanceof e3)) throw new TypeError("Cannot call a class as a function");
            }
            function La(t3, e3) {
              for (var r2 = 0; r2 < e3.length; r2++) {
                var n2 = e3[r2];
                n2.enumerable = n2.enumerable || false, n2.configurable = true, "value" in n2 && (n2.writable = true), Object.defineProperty(t3, Na(n2.key), n2);
              }
            }
            function Fa(t3, e3, r2) {
              return e3 && La(t3.prototype, e3), r2 && La(t3, r2), Object.defineProperty(t3, "prototype", { writable: false }), t3;
            }
            function Na(t3) {
              var e3 = function(t4) {
                if ("object" != Ba(t4) || !t4) return t4;
                var e4 = t4[Symbol.toPrimitive];
                if (void 0 !== e4) {
                  var r2 = e4.call(t4, "string");
                  if ("object" != Ba(r2)) return r2;
                  throw new TypeError("@@toPrimitive must return a primitive value.");
                }
                return String(t4);
              }(t3);
              return "symbol" == Ba(e3) ? e3 : e3 + "";
            }
            function za() {
              try {
                var t3 = !Boolean.prototype.valueOf.call(Reflect.construct(Boolean, [], function() {
                }));
              } catch (t4) {
              }
              return (za = function() {
                return !!t3;
              })();
            }
            function Wa(t3) {
              return Wa = Object.setPrototypeOf ? Object.getPrototypeOf.bind() : function(t4) {
                return t4.__proto__ || Object.getPrototypeOf(t4);
              }, Wa(t3);
            }
            function Ga(t3, e3) {
              return Ga = Object.setPrototypeOf ? Object.setPrototypeOf.bind() : function(t4, e4) {
                return t4.__proto__ = e4, t4;
              }, Ga(t3, e3);
            }
            var Ha = [], qa = [], $a = function(t3) {
              function e3() {
                return Da(this, e3), function(t4, e4, r2) {
                  return e4 = Wa(e4), function(t5, e5) {
                    if (e5 && ("object" == Ba(e5) || "function" == typeof e5)) return e5;
                    if (void 0 !== e5) throw new TypeError("Derived constructors may only return object or undefined");
                    return function(t6) {
                      if (void 0 === t6) throw new ReferenceError("this hasn't been initialised - super() hasn't been called");
                      return t6;
                    }(t5);
                  }(t4, za() ? Reflect.construct(e4, r2 || [], Wa(t4).constructor) : e4.apply(t4, r2));
                }(this, e3);
              }
              return function(t4, e4) {
                if ("function" != typeof e4 && null !== e4) throw new TypeError("Super expression must either be null or a function");
                t4.prototype = Object.create(e4 && e4.prototype, { constructor: { value: t4, writable: true, configurable: true } }), Object.defineProperty(t4, "prototype", { writable: false }), e4 && Ga(t4, e4);
              }(e3, t3), Fa(e3, [{ key: "loopTimes", get: function() {
                return ku.loopTimes;
              } }, { key: "isDarkmode", get: function() {
                return Ru.isDarkmode;
              } }, { key: "addCss", value: function(t4, e4) {
                (arguments.length > 2 && void 0 !== arguments[2] && !arguments[2] ? qa : Ha).push(Pu.genCss(t4, e4.map(function(t5) {
                  var e5 = t5.key, r2 = t5.value;
                  return Pu.genCssKV(e5, r2);
                }).join("")));
              } }]);
            }(Ta);
            ka = k.FIRST_PAGE_STYLE, Ca = k.OTHER_PAGE_STYLE, Aa = k.FIRST_PAGE_STYLE_NO_MQ, Pa = k.OTHER_PAGE_STYLE_NO_MQ;
            var Ya = function() {
              return Fa(function t3() {
                Da(this, t3), Ia(this, "_plugins", []), Ia(this, "length", 0), Ia(this, "loopTimes", 0), Ia(this, ka, ""), Ia(this, Ca, ""), Ia(this, Aa, ""), Ia(this, Pa, "");
              }, [{ key: "extend", value: function(t3) {
                this._plugins.push(new (t3($a))()), this.length++;
              } }, { key: "emit", value: function(t3) {
                for (var e3 = arguments.length, r2 = new Array(e3 > 1 ? e3 - 1 : 0), n2 = 1; n2 < e3; n2++) r2[n2 - 1] = arguments[n2];
                this._plugins.forEach(function(e4) {
                  var n3;
                  null === (n3 = e4[t3]) || void 0 === n3 || n3.call.apply(n3, [e4].concat(r2));
                });
              } }, { key: "addCss", value: function() {
                arguments.length > 0 && void 0 !== arguments[0] && arguments[0] ? (this[k.FIRST_PAGE_STYLE] += Ha.join(""), this[k.FIRST_PAGE_STYLE_NO_MQ] += qa.join("")) : (this[k.OTHER_PAGE_STYLE] += Ha.join(""), this[k.OTHER_PAGE_STYLE_NO_MQ] += qa.join(""));
              } }, { key: "resetCss", value: function() {
                Ha = [], qa = [];
              } }, { key: "reset", value: function() {
                this._plugins = [], this.length = 0, this.loopTimes = 0, this[k.FIRST_PAGE_STYLE] = "", this[k.OTHER_PAGE_STYLE] = "", this[k.FIRST_PAGE_STYLE_NO_MQ] = "", this[k.OTHER_PAGE_STYLE_NO_MQ] = "", this.resetCss();
              } }]);
            }();
            function Ua(t3) {
              return Ua = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, Ua(t3);
            }
            function Ja(t3, e3) {
              for (var r2 = 0; r2 < e3.length; r2++) {
                var n2 = e3[r2];
                n2.enumerable = n2.enumerable || false, n2.configurable = true, "value" in n2 && (n2.writable = true), Object.defineProperty(t3, Xa(n2.key), n2);
              }
            }
            function Va(t3, e3, r2) {
              return (e3 = Xa(e3)) in t3 ? Object.defineProperty(t3, e3, { value: r2, enumerable: true, configurable: true, writable: true }) : t3[e3] = r2, t3;
            }
            function Xa(t3) {
              var e3 = function(t4) {
                if ("object" != Ua(t4) || !t4) return t4;
                var e4 = t4[Symbol.toPrimitive];
                if (void 0 !== e4) {
                  var r2 = e4.call(t4, "string");
                  if ("object" != Ua(r2)) return r2;
                  throw new TypeError("@@toPrimitive must return a primitive value.");
                }
                return String(t4);
              }(t3);
              return "symbol" == Ua(e3) ? e3 : e3 + "";
            }
            var Ka = function() {
              return function(t3, e3) {
                return e3 && Ja(t3.prototype, e3), Object.defineProperty(t3, "prototype", { writable: false }), t3;
              }(function t3(e3) {
                !function(t4, e4) {
                  if (!(t4 instanceof e4)) throw new TypeError("Cannot call a class as a function");
                }(this, t3), Va(this, "_prefix", void 0), Va(this, "_queue", []), Va(this, "_idx", 0), this._prefix = e3;
              }, [{ key: "length", get: function() {
                return this._queue.length;
              } }, { key: "push", value: function(t3) {
                var e3 = "".concat(this._prefix).concat(this._idx++);
                ma(t3, e3), this._queue.push({ el: t3, className: e3, updated: !Ma.delayBgJudge });
              } }, { key: "forEach", value: function(t3) {
                var e3 = [];
                for (this._queue.forEach(function(r3, n2) {
                  r3.updated && (e3.unshift(n2), Ua(t3) && t3(r3.el));
                }); e3.length; ) {
                  var r2 = e3.shift();
                  void 0 !== r2 && this._queue.splice(r2, 1);
                }
              } }, { key: "update", value: function(t3) {
                this._queue.forEach(function(e3) {
                  e3.updated || Array.prototype.some.call(t3, function(t4) {
                    return 1 === t4.nodeType && ga(t4, true).indexOf(e3.className) > -1 && (e3.el = t4, e3.updated = true, true);
                  });
                });
              } }, { key: "reset", value: function() {
                this._queue = [], this._idx = 0;
              } }]);
            }();
            function Qa(t3) {
              return Qa = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, Qa(t3);
            }
            function Za(t3, e3) {
              for (var r2 = 0; r2 < e3.length; r2++) {
                var n2 = e3[r2];
                n2.enumerable = n2.enumerable || false, n2.configurable = true, "value" in n2 && (n2.writable = true), Object.defineProperty(t3, eu(n2.key), n2);
              }
            }
            function tu(t3, e3, r2) {
              return (e3 = eu(e3)) in t3 ? Object.defineProperty(t3, e3, { value: r2, enumerable: true, configurable: true, writable: true }) : t3[e3] = r2, t3;
            }
            function eu(t3) {
              var e3 = function(t4) {
                if ("object" != Qa(t4) || !t4) return t4;
                var e4 = t4[Symbol.toPrimitive];
                if (void 0 !== e4) {
                  var r2 = e4.call(t4, "string");
                  if ("object" != Qa(r2)) return r2;
                  throw new TypeError("@@toPrimitive must return a primitive value.");
                }
                return String(t4);
              }(t3);
              return "symbol" == Qa(e3) ? e3 : e3 + "";
            }
            var ru, nu, ou = function() {
              return function(t3, e3) {
                return e3 && Za(t3.prototype, e3), Object.defineProperty(t3, "prototype", { writable: false }), t3;
              }(function t3(e3) {
                !function(t4, e4) {
                  if (!(t4 instanceof e4)) throw new TypeError("Cannot call a class as a function");
                }(this, t3), tu(this, "classNameReg", void 0), tu(this, "_prefix", void 0), tu(this, "_stack", []), tu(this, "_idx", 0), this._prefix = e3, this.classNameReg = new RegExp("".concat(this._prefix, "\\d+"));
              }, [{ key: "push", value: function(t3, e3, r2) {
                var n2 = "".concat(this._prefix).concat(this._idx++);
                ma(t3, n2), this._stack.unshift({ elOld: t3, el: t3, className: n2, cssKV: e3, updated: !Ma.delayBgJudge, cb: r2 });
              } }, { key: "contains", value: function(t3, e3) {
                var r2 = t3.getBoundingClientRect(), n2 = [];
                for (this._stack.forEach(function(t4, e4) {
                  if (t4.updated) {
                    t4.rect || (t4.rect = t4.el.getBoundingClientRect());
                    var o3 = t4.rect;
                    r2.top >= o3.bottom || r2.bottom <= o3.top || r2.left >= o3.right || r2.right <= o3.left || n2.unshift(e4);
                  }
                }); n2.length; ) {
                  var o2 = n2.shift();
                  void 0 !== o2 && e3(this._stack.splice(o2, 1)[0]);
                }
              } }, { key: "update", value: function(t3) {
                this._stack.forEach(function(e3) {
                  e3.updated || Array.prototype.some.call(t3, function(t4) {
                    return 1 === t4.nodeType && ga(t4, true).indexOf(e3.className) > -1 && (e3.el = t4, e3.updated = true, true);
                  });
                });
              } }, { key: "reset", value: function() {
                this._stack = [], this._idx = 0;
              } }]);
            }();
            function iu(t3) {
              return iu = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, iu(t3);
            }
            function au(t3, e3) {
              if (t3) {
                if ("string" == typeof t3) return uu(t3, e3);
                var r2 = {}.toString.call(t3).slice(8, -1);
                return "Object" === r2 && t3.constructor && (r2 = t3.constructor.name), "Map" === r2 || "Set" === r2 ? Array.from(t3) : "Arguments" === r2 || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(r2) ? uu(t3, e3) : void 0;
              }
            }
            function uu(t3, e3) {
              (null == e3 || e3 > t3.length) && (e3 = t3.length);
              for (var r2 = 0, n2 = Array(e3); r2 < e3; r2++) n2[r2] = t3[r2];
              return n2;
            }
            function cu(t3, e3) {
              for (var r2 = 0; r2 < e3.length; r2++) {
                var n2 = e3[r2];
                n2.enumerable = n2.enumerable || false, n2.configurable = true, "value" in n2 && (n2.writable = true), Object.defineProperty(t3, lu(n2.key), n2);
              }
            }
            function su(t3, e3, r2) {
              return (e3 = lu(e3)) in t3 ? Object.defineProperty(t3, e3, { value: r2, enumerable: true, configurable: true, writable: true }) : t3[e3] = r2, t3;
            }
            function lu(t3) {
              var e3 = function(t4) {
                if ("object" != iu(t4) || !t4) return t4;
                var e4 = t4[Symbol.toPrimitive];
                if (void 0 !== e4) {
                  var r2 = e4.call(t4, "string");
                  if ("object" != iu(r2)) return r2;
                  throw new TypeError("@@toPrimitive must return a primitive value.");
                }
                return String(t4);
              }(t3);
              return "symbol" == iu(e3) ? e3 : e3 + "";
            }
            var fu = function(t3) {
              return t3.FIRST_PAGE_STYLE = "_firstPageStyle", t3.OTHER_PAGE_STYLE = "_otherPageStyle", t3;
            }(fu || {});
            ru = fu.FIRST_PAGE_STYLE, nu = fu.OTHER_PAGE_STYLE;
            var pu = function() {
              return function(t3, e3) {
                return e3 && cu(t3.prototype, e3), Object.defineProperty(t3, "prototype", { writable: false }), t3;
              }(function t3() {
                !function(t4, e3) {
                  if (!(t4 instanceof e3)) throw new TypeError("Cannot call a class as a function");
                }(this, t3), su(this, ru, ""), su(this, nu, ""), su(this, "_watcher", {}), su(this, "_styleIdx", 0), su(this, "isFinish", false);
              }, [{ key: "genCssKV", value: function(t3, e3) {
                var r2, n2;
                return null === (r2 = (n2 = this._watcher)[t3]) || void 0 === r2 || r2.call(n2), "".concat(t3, ": ").concat(e3, " !important;");
              } }, { key: "genCss", value: function(t3, e3) {
                return "".concat("dark" === Ma.mode ? "html.".concat(l, " ") : "").concat(Ma.cssSelectorsPrefix && "".concat(Ma.cssSelectorsPrefix, " "), ".").concat(t3, "{").concat(e3, "}");
              } }, { key: "addCss", value: function(t3) {
                var e3 = arguments.length > 1 && void 0 !== arguments[1] && arguments[1];
                this[e3 ? fu.FIRST_PAGE_STYLE : fu.OTHER_PAGE_STYLE] += t3, ku.addCss(e3);
              } }, { key: "writeStyle", value: function() {
                var t3 = arguments.length > 0 && void 0 !== arguments[0] && arguments[0];
                !t3 && Ru.isDarkmode && (this.isFinish = true);
                var e3 = [].concat(function(t4) {
                  return function(t5) {
                    if (Array.isArray(t5)) return uu(t5);
                  }(t4) || function(t5) {
                    if ("undefined" != typeof Symbol && null != t5[Symbol.iterator] || null != t5["@@iterator"]) return Array.from(t5);
                  }(t4) || au(t4) || function() {
                    throw new TypeError("Invalid attempt to spread non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
                  }();
                }(Ru.isDarkmode ? [{ target: this, key: [fu.FIRST_PAGE_STYLE, fu.OTHER_PAGE_STYLE], needMediaQuery: true }] : []), [{ target: ku, key: [k.FIRST_PAGE_STYLE, k.OTHER_PAGE_STYLE], needMediaQuery: true }, { target: ku, key: [k.FIRST_PAGE_STYLE_NO_MQ, k.OTHER_PAGE_STYLE_NO_MQ], needMediaQuery: false }]).map(function(e4) {
                  var r2 = e4.target, n2 = function(t4, e5) {
                    return function(t5) {
                      if (Array.isArray(t5)) return t5;
                    }(t4) || function(t5, e6) {
                      var r3 = null == t5 ? null : "undefined" != typeof Symbol && t5[Symbol.iterator] || t5["@@iterator"];
                      if (null != r3) {
                        var n3, o3, i3, a2, u3 = [], c3 = true, s2 = false;
                        try {
                          if (i3 = (r3 = r3.call(t5)).next, 0 === e6) {
                            if (Object(r3) !== r3) return;
                            c3 = false;
                          } else for (; !(c3 = (n3 = i3.call(r3)).done) && (u3.push(n3.value), u3.length !== e6); c3 = true) ;
                        } catch (t6) {
                          s2 = true, o3 = t6;
                        } finally {
                          try {
                            if (!c3 && null != r3.return && (a2 = r3.return(), Object(a2) !== a2)) return;
                          } finally {
                            if (s2) throw o3;
                          }
                        }
                        return u3;
                      }
                    }(t4, e5) || au(t4, e5) || function() {
                      throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
                    }();
                  }(e4.key, 2), o2 = n2[0], i2 = n2[1], u2 = e4.needMediaQuery, c2 = "";
                  return t3 ? (c2 = r2[o2], r2[o2] = "") : (c2 = r2[i2] = r2[o2] + r2[i2], r2[o2] = "", r2[i2] = ""), c2 ? "dark" !== Ma.mode && u2 ? "@media ".concat(a, " {").concat(c2, "}") : c2 : "";
                }).join("");
                e3 && !Ma.noEmit && document.head.insertAdjacentHTML("beforeend", '<style id="'.concat(s, "_").concat(this._styleIdx++, '" type="text/css">').concat(e3, "</style>"));
              } }, { key: "watch", value: function(t3, e3) {
                this._watcher[t3] = e3;
              } }, { key: "unwatch", value: function(t3) {
                delete this._watcher[t3];
              } }, { key: "reset", value: function() {
                for (var t3 = 0; t3 < this._styleIdx; t3++) {
                  var e3, r2 = document.getElementById("".concat(s, "_").concat(t3));
                  null == r2 || null === (e3 = r2.parentNode) || void 0 === e3 || e3.removeChild(r2);
                }
                this.isFinish = false, this._styleIdx = 0;
              } }]);
            }();
            function hu(t3) {
              return hu = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, hu(t3);
            }
            function yu(t3, e3) {
              for (var r2 = 0; r2 < e3.length; r2++) {
                var n2 = e3[r2];
                n2.enumerable = n2.enumerable || false, n2.configurable = true, "value" in n2 && (n2.writable = true), Object.defineProperty(t3, gu(n2.key), n2);
              }
            }
            function du(t3, e3, r2) {
              return (e3 = gu(e3)) in t3 ? Object.defineProperty(t3, e3, { value: r2, enumerable: true, configurable: true, writable: true }) : t3[e3] = r2, t3;
            }
            function gu(t3) {
              var e3 = function(t4) {
                if ("object" != hu(t4) || !t4) return t4;
                var e4 = t4[Symbol.toPrimitive];
                if (void 0 !== e4) {
                  var r2 = e4.call(t4, "string");
                  if ("object" != hu(r2)) return r2;
                  throw new TypeError("@@toPrimitive must return a primitive value.");
                }
                return String(t4);
              }(t3);
              return "symbol" == hu(e3) ? e3 : e3 + "";
            }
            function vu(t3) {
              return (arguments.length > 1 && void 0 !== arguments[1] && arguments[1] ? [] : [t3]).concat(Array.from(t3.querySelectorAll("*")));
            }
            var mu = { "ue-table-interlace-color-single": "#fcfcfc", "ue-table-interlace-color-double": "#f7faff" }, bu = function() {
              return function(t3, e3) {
                return e3 && yu(t3.prototype, e3), Object.defineProperty(t3, "prototype", { writable: false }), t3;
              }(function t3() {
                !function(t4, e3) {
                  if (!(t4 instanceof e3)) throw new TypeError("Cannot call a class as a function");
                }(this, t3), du(this, "_els", []), du(this, "_firstPageEls", []), du(this, "_delayEls", []), du(this, "showFirstPage", false);
              }, [{ key: "length", get: function() {
                return this._els.length;
              } }, { key: "set", value: function() {
                var t3 = arguments.length > 0 && void 0 !== arguments[0] ? arguments[0] : [];
                this._els = t3;
              } }, { key: "get", value: function() {
                var t3 = [];
                return this._els.length ? (t3 = this._els, Ru.isDarkmode && (this._els = [])) : this._delayEls.length ? (t3 = this._delayEls, this._delayEls = []) : Ma.container && (t3 = Array.from(Ma.container.querySelectorAll("*"))), t3;
              } }, { key: "delay", value: function() {
                var t3 = this;
                Array.prototype.forEach.call(this._els, function(e3) {
                  return t3._delayEls.push(e3);
                }), this._els = [];
              } }, { key: "hasDelay", value: function() {
                return !this._els.length && (this._delayEls.length > 0 || null !== Ma.container);
              } }, { key: "addFirstPageNode", value: function(t3) {
                this._firstPageEls.push(t3);
              } }, { key: "showFirstPageNodes", value: function() {
                this._firstPageEls.forEach(function(t3) {
                  !ya(t3, "visibility") && da(t3, { visibility: "visible" });
                }), this.showFirstPage = true;
              } }, { key: "emptyFirstPageNodes", value: function() {
                this._firstPageEls = [];
              } }, { key: "reset", value: function() {
                this._els = [], this._firstPageEls = [], this._delayEls = [], this.showFirstPage = false;
              } }]);
            }();
            function wu(t3) {
              return wu = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(t4) {
                return typeof t4;
              } : function(t4) {
                return t4 && "function" == typeof Symbol && t4.constructor === Symbol && t4 !== Symbol.prototype ? "symbol" : typeof t4;
              }, wu(t3);
            }
            function Su(t3, e3) {
              return function(t4) {
                if (Array.isArray(t4)) return t4;
              }(t3) || function(t4, e4) {
                var r2 = null == t4 ? null : "undefined" != typeof Symbol && t4[Symbol.iterator] || t4["@@iterator"];
                if (null != r2) {
                  var n2, o2, i2, a2, u2 = [], c2 = true, s2 = false;
                  try {
                    if (i2 = (r2 = r2.call(t4)).next, 0 === e4) {
                      if (Object(r2) !== r2) return;
                      c2 = false;
                    } else for (; !(c2 = (n2 = i2.call(r2)).done) && (u2.push(n2.value), u2.length !== e4); c2 = true) ;
                  } catch (t5) {
                    s2 = true, o2 = t5;
                  } finally {
                    try {
                      if (!c2 && null != r2.return && (a2 = r2.return(), Object(a2) !== a2)) return;
                    } finally {
                      if (s2) throw o2;
                    }
                  }
                  return u2;
                }
              }(t3, e3) || Ou(t3, e3) || function() {
                throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
              }();
            }
            function Ou(t3, e3) {
              if (t3) {
                if ("string" == typeof t3) return Mu(t3, e3);
                var r2 = {}.toString.call(t3).slice(8, -1);
                return "Object" === r2 && t3.constructor && (r2 = t3.constructor.name), "Map" === r2 || "Set" === r2 ? Array.from(t3) : "Arguments" === r2 || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(r2) ? Mu(t3, e3) : void 0;
              }
            }
            function Mu(t3, e3) {
              (null == e3 || e3 > t3.length) && (e3 = t3.length);
              for (var r2 = 0, n2 = Array(e3); r2 < e3; r2++) n2[r2] = t3[r2];
              return n2;
            }
            function xu(t3, e3) {
              for (var r2 = 0; r2 < e3.length; r2++) {
                var n2 = e3[r2];
                n2.enumerable = n2.enumerable || false, n2.configurable = true, "value" in n2 && (n2.writable = true), Object.defineProperty(t3, Eu(n2.key), n2);
              }
            }
            function _u(t3, e3, r2) {
              return (e3 = Eu(e3)) in t3 ? Object.defineProperty(t3, e3, { value: r2, enumerable: true, configurable: true, writable: true }) : t3[e3] = r2, t3;
            }
            function Eu(t3) {
              var e3 = function(t4) {
                if ("object" != wu(t4) || !t4) return t4;
                var e4 = t4[Symbol.toPrimitive];
                if (void 0 !== e4) {
                  var r2 = e4.call(t4, "string");
                  if ("object" != wu(r2)) return r2;
                  throw new TypeError("@@toPrimitive must return a primitive value.");
                }
                return String(t4);
              }(t3);
              return "symbol" == wu(e3) ? e3 : e3 + "";
            }
            var ju = function() {
              return function(t3, e3) {
                return e3 && xu(t3.prototype, e3), Object.defineProperty(t3, "prototype", { writable: false }), t3;
              }(function t3() {
                !function(t4, e3) {
                  if (!(t4 instanceof e3)) throw new TypeError("Cannot call a class as a function");
                }(this, t3), _u(this, "_idx", 0), _u(this, "_defaultDarkTextColorRgb", [0, 0, 0, 0]), _u(this, "_defaultDarkBgColorRgb", [0, 0, 0, 0]), _u(this, "_defaultDarkBgColorHSL", []), _u(this, "_defaultDarkTextColorBrightness", 0), _u(this, "_defaultDarkBgColorBrightness", 0), _u(this, "_defaultDarkBgColorHslBrightness", 0), _u(this, "_maxLimitOffsetBrightness", 0), _u(this, "_inheritTargets", null), _u(this, "isDarkmode", false);
              }, [{ key: "_inheritNodes", value: function(t3) {
                return this._inheritTargets ? this._inheritTargets.filter(function(e3) {
                  return t3.contains(e3);
                }) : vu(t3);
              } }, { key: "_isInvertGrayColor", value: function(t3) {
                var e3 = qi(t3);
                if (!e3) return false;
                var r2 = Ui(e3), n2 = Yi(e3);
                return 0 === r2[1] && r2[2] > 40 || ia(n2) > 250;
              } }, { key: "_adjustBrightness", value: function(t3, e3, r2) {
                var n2 = arguments.length > 3 && void 0 !== arguments[3] && arguments[3], o2 = arguments.length > 4 && void 0 !== arguments[4] && arguments[4], i2 = null, a2 = "";
                if (r2.isBgColor) {
                  if (t3.alpha >= 0.05 && wa(e3, d) && this._inheritNodes(e3).forEach(function(t4) {
                    Oa(t4, d);
                  }), wa(e3, v)) {
                    if (wa(e3, v) === Ki(t3) || this.getContrast(wa(e3, v), Ki(t3)) < 1.1) return { newColor: o2 ? t3 : null, extStyle: a2 };
                    this._inheritNodes(e3).forEach(function(t4) {
                      Oa(t4, v);
                    });
                  }
                  var u2 = wa(e3, p) || Ma.defaultDarkBgColor;
                  if (i2 = this.adjustBackgroundBrightness(t3, u2), !r2.hasInlineColor) {
                    var c2 = na([u2, i2 || t3]), s2 = qi(wa(e3, h) || Ma.defaultLightTextColor);
                    if (s2) {
                      var l2 = this._adjustBrightness(s2, e3, { isBgColor: false, isTextShadow: false, isTextColor: true, isBorderColor: false, hasInlineColor: true, parentElementBgColor: c2 }, n2, o2);
                      a2 += Pu.genCssKV("color", Ki(l2.newColor || s2)), this._inheritNodes(e3).forEach(function(t4) {
                        Sa(t4, f, na([c2, l2.newColor || s2])), Sa(t4, h, s2);
                      });
                    }
                  }
                } else if (r2.isTextColor || r2.isBorderColor) {
                  var g2 = qi(r2.parentElementBgColor || r2.isTextColor && wa(e3, p) || Ma.defaultDarkBgColor);
                  if (g2 && (!wa(e3, d) || !this._isInvertGrayColor(wa(e3, y) || Ma.defaultLightBgColor))) {
                    i2 = this.adjustTextBrightness(t3, g2);
                    var m2 = Ra.AFTER_CONVERT_TEXT_COLOR;
                    n2 ? m2 = Ra.AFTER_CONVERT_TEXT_COLOR_BY_UPDATE_STYLE : o2 && (m2 = Ra.AFTER_CONVERT_TEXT_COLOR_BY_RESET), ku.emit(m2, e3, { fontColor: i2, bgColor: g2 });
                  }
                } else r2.isTextShadow && (wa(e3, d) && this._isInvertGrayColor(t3) || (i2 = this.adjustBackgroundBrightness(t3, wa(e3, p) || Ma.defaultDarkBgColor)));
                return { newColor: i2 && Ki(t3) !== Ki(i2) ? i2 : null, extStyle: a2 };
              } }, { key: "_updateBgWithGradient", value: function(t3, e3, r2, n2) {
                var o2 = arguments.length > 4 && void 0 !== arguments[4] && arguments[4], i2 = arguments.length > 5 && void 0 !== arguments[5] && arguments[5], a2 = arguments.length > 6 && void 0 !== arguments[6] ? arguments[6] : null, u2 = wa(e3, p) || Ma.defaultDarkBgColor, c2 = na([u2, a2 || t3]), s2 = na([wa(e3, y) || Ma.defaultLightBgColor, t3]);
                this._inheritNodes(e3).forEach(function(t4) {
                  Sa(t4, p, c2), Sa(t4, y, s2);
                });
                var l2 = n2.slice(-1)[0];
                if (!l2) return "";
                var d2 = null, g2 = b.TEXT_COLOR.indexOf(l2[0]) >= 5;
                if (g2 ? d2 = qi(ea(l2[1])) : "FONT" === e3.nodeName ? this._try(function() {
                  var t4 = e3.getAttribute("color");
                  if (t4) {
                    var r3 = qi(t4);
                    r3 && (d2 = r3, g2 = true);
                  }
                }) : d2 = qi(wa(e3, h) || Ma.defaultLightTextColor), null === d2) return "";
                var v2 = this._adjustBrightness(d2, e3, { isBgColor: false, isTextShadow: false, isTextColor: true, isBorderColor: false, hasInlineColor: g2 }, o2, i2), m2 = na([c2, v2.newColor || d2]), w2 = d2;
                return this._inheritNodes(e3).forEach(function(t4) {
                  Sa(t4, f, m2), Sa(t4, h, w2);
                }), v2.newColor ? Pu.genCss(r2, Pu.genCssKV("color", Ki(v2.newColor))) : "";
              } }, { key: "_try", value: function(t3) {
                try {
                  return t3();
                } catch (t4) {
                  var e3;
                  console.log("An error occurred when running the dark mode conversion algorithm\n", t4), null === (e3 = Ma.error) || void 0 === e3 || e3.call(Ma, t4);
                }
              } }, { key: "init", value: function() {
                var t3 = qi(Ma.defaultDarkTextColor);
                t3 && (this._defaultDarkTextColorRgb = Yi(t3));
                var e3 = qi(Ma.defaultDarkBgColor);
                e3 && (this._defaultDarkBgColorRgb = Yi(e3), this._defaultDarkBgColorHSL = Ui(e3)), this._defaultDarkTextColorBrightness = ia(this._defaultDarkTextColorRgb), this._defaultDarkBgColorBrightness = ia(this._defaultDarkBgColorRgb), this._defaultDarkBgColorHslBrightness = this._defaultDarkBgColorHSL[2], this._maxLimitOffsetBrightness = Math.max(this._defaultDarkTextColorBrightness - this._defaultDarkBgColorBrightness, 0);
              } }, { key: "rebuildAncestorExpando", value: function(t3, e3) {
                var r2 = this;
                if (t3 && t3.length && e3) {
                  for (var n2 = [], o2 = e3; o2 && (n2.unshift(o2), o2 !== Ma.container); ) o2 = o2.parentElement;
                  var i2 = [].concat(n2, function(t4) {
                    return function(t5) {
                      if (Array.isArray(t5)) return Mu(t5);
                    }(t4) || function(t5) {
                      if ("undefined" != typeof Symbol && null != t5[Symbol.iterator] || null != t5["@@iterator"]) return Array.from(t5);
                    }(t4) || Ou(t4) || function() {
                      throw new TypeError("Invalid attempt to spread non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
                    }();
                  }(t3));
                  n2.forEach(function(t4) {
                    return r2.convert(t4, [], false, false, true, i2);
                  });
                }
              } }, { key: "convert", value: function(t3) {
                var e3 = this, r2 = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : [], n2 = arguments.length > 2 && void 0 !== arguments[2] && arguments[2], o2 = arguments.length > 3 && void 0 !== arguments[3] && arguments[3], i2 = arguments.length > 4 && void 0 !== arguments[4] && arguments[4], a2 = arguments.length > 5 ? arguments[5] : void 0;
                if (this._inheritTargets = a2 || null, !i2) {
                  ku.resetCss();
                  var s2 = Ra.BEFORE_CONVERT_NODE;
                  n2 ? s2 = Ra.BEFORE_CONVERT_NODE_BY_UPDATE_STYLE : o2 && (s2 = Ra.BEFORE_CONVERT_NODE_BY_RESET), ku.emit(s2, t3);
                }
                var l2 = "", m2 = "";
                if (this.isDarkmode || n2 || o2 || i2) {
                  var x2 = t3.nodeName;
                  if (Ma.whitelist.tagName.indexOf(x2) > -1) return "";
                  if (Ma.whitelist.attribute.some(function(e4) {
                    return t3.hasAttribute(e4);
                  })) return "";
                  if (0 === r2.length) {
                    var k2 = ya(t3, "cssText");
                    r2 = (k2 && k2.replace(/("[^;]*);([^;]*")|('[^;]*);([^;]*')/g, "$1$3".concat("<$#_SEMICOLON_#$>", "$2$4")).split(";") || []).map(function(t4) {
                      var e4 = t4.indexOf(":");
                      return [ha(t4.slice(0, e4).toLowerCase() || ""), ha(t4.slice(e4 + 1).replace(M, ";") || "")];
                    });
                  }
                  var C2 = false, A2 = false, P2 = false, T2 = "", R2 = "";
                  r2 = r2.filter(function(t4) {
                    var e4 = Su(t4, 2), r3 = e4[0], n3 = e4[1];
                    return "color" === r3 ? C2 = true : /background/i.test(r3) && (A2 = true, "background-position" === r3 ? T2 = n3 : "background-size" === r3 && (R2 = n3)), (/background/i.test(r3) || /^(-webkit-)?border-image/.test(r3)) && j.test(n3) && (P2 = true), w.indexOf(r3) > -1;
                  }).sort(function(t4, e4) {
                    var r3 = Su(t4, 1)[0], n3 = Su(e4, 1)[0];
                    return "color" === r3 || "background-image" === r3 && "background-color" === n3 || 0 === n3.indexOf("-webkit-text") ? 1 : -1;
                  }), S.indexOf(x2) > -1 && !A2 && this._try(function() {
                    var e4 = function(t4) {
                      var e5 = null;
                      return ga(t4, true).some(function(t5) {
                        return !!mu.hasOwnProperty(t5) && (e5 = mu[t5], true);
                      }), e5;
                    }(t3);
                    if (e4 || (e4 = t3.getAttribute("bgcolor")), e4) {
                      var n3 = qi(e4);
                      n3 && (r2.unshift(["background-color", Ki(n3)]), A2 = true);
                    }
                  }), "FONT" !== x2 || C2 || this._try(function() {
                    var e4 = t3.getAttribute("color");
                    if (e4) {
                      var n3 = qi(e4);
                      n3 && (r2.push(["color", Ki(n3)]), C2 = true);
                    }
                  });
                  var B2 = "", I2 = "", D2 = 0;
                  r2.some(function(t4, r3) {
                    var n3 = Su(t4, 2), o3 = n3[0], i3 = n3[1];
                    return e3._try(function() {
                      if (0 !== o3.indexOf("-webkit-text")) return D2 = r3, true;
                      switch (o3) {
                        case "-webkit-text-fill-color":
                          B2 = ra(i3);
                          break;
                        case "-webkit-text-stroke":
                          var t5 = i3.split(" ");
                          2 === t5.length && (I2 = ra(t5[1]));
                          break;
                        case "-webkit-text-stroke-color":
                          I2 = ra(i3);
                      }
                      return false;
                    });
                  }), B2 && (C2 ? r2[r2.length - 1] = ["-webkit-text-fill-color", B2] : (r2.push(["-webkit-text-fill-color", B2]), C2 = true)), D2 && (r2.splice(0, D2), I2 && r2.unshift(["-webkit-text-stroke-color", I2]));
                  var L2 = "", F2 = "", N2 = n2 || o2 ? ga(t3) : "";
                  if (N2) {
                    var z2 = N2.match(c);
                    z2 && (L2 = z2[0]), (z2 = N2.match(Au.classNameReg)) && (F2 = z2[0]);
                  }
                  var W2 = "", G2 = o2;
                  G2 && Pu.watch("color", function() {
                    G2 = false, Pu.unwatch("color");
                  }), r2.forEach(function(a3) {
                    var u2 = Su(a3, 2), c2 = u2[0], s3 = u2[1];
                    return e3._try(function() {
                      var a4 = s3, u3 = false, w2 = b.BG_COLOR.indexOf(c2) > -1, S2 = b.TEXT_SHADOW.indexOf(c2) > -1, M2 = b.TEXT_COLOR.indexOf(c2), x3 = b.BORDER_COLOR.indexOf(c2) > -1, k3 = /gradient/.test(s3), B3 = [], I3 = "", D3 = null, L3 = null;
                      if (s3 = ea(s3, k3), _.test(s3)) {
                        if (k3) {
                          E.lastIndex = 0;
                          for (var N3 = E.exec(s3); N3; ) B3.push(N3[0]), N3 = E.exec(s3);
                          D3 = na(B3, "mix");
                        }
                        var z3 = 0, H3 = "";
                        if (s3 = s3.replace(E, function(r3) {
                          var i3 = null;
                          if (k3) {
                            if (i3 = D3, u3 = true, H3) return z3++, H3;
                          } else i3 = qi(r3);
                          if (i3 && i3.alpha >= 0.05) {
                            var a5 = e3._adjustBrightness(i3, t3, { isBgColor: w2, isTextShadow: S2, isTextColor: M2 > -1, isBorderColor: x3, hasInlineColor: C2 }, n2, o2), c3 = !(P2 && e3._isInvertGrayColor(w2 ? i3 : wa(t3, y) || Ma.defaultLightBgColor)) && a5.newColor;
                            if (I3 += a5.extStyle, (w2 || M2 >= 5) && 0 === z3) {
                              var s4 = na([wa(t3, p) || Ma.defaultDarkBgColor, c3 || i3]), l3 = w2 ? na([wa(t3, y) || Ma.defaultLightBgColor, i3]) : i3;
                              e3._inheritNodes(t3).forEach(function(t4) {
                                w2 ? (Sa(t4, p, s4), Sa(t4, y, l3)) : (Sa(t4, f, s4), Sa(t4, h, l3));
                              });
                            }
                            c3 && (u3 = true), z3++;
                            var d2 = Ki(c3 || i3);
                            return k3 && (H3 = d2), d2;
                          }
                          if (!k3) return r3;
                          var g2 = null === D3 ? r3 : Ki(D3);
                          return k3 && (H3 = g2), g2;
                        }).replace(/\s?!\s?important/gi, ""), k3) {
                          E.lastIndex = 0;
                          var q2 = E.exec(s3);
                          L3 = q2 ? qi(q2[0]) : D3;
                        }
                      }
                      if (I3 && (W2 += I3), !(t3 instanceof SVGElement)) {
                        var $2 = /^background/.test(c2), Y2 = /^(-webkit-)?border-image/.test(c2);
                        if (($2 || Y2) && j.test(s3)) {
                          u3 = true;
                          var U2 = wa(t3, y) || Ma.defaultLightBgColor, J2 = wa(t3, p) || Ma.defaultDarkBgColor, V2 = e3._isInvertGrayColor(U2) ? U2 : J2;
                          if (/^(.*?)url\(([^)]*)\)(.*)$/i.test(s3)) {
                            var X2 = "";
                            !wa(t3, d) && e3._inheritNodes(t3).forEach(function(t4) {
                              Sa(t4, d, true);
                            }), $2 ? (X2 = Pu.genCssKV(c2, "".concat(s3, ",linear-gradient(").concat(V2, ", ").concat(V2, ")")), T2 && (W2 += Pu.genCssKV("background-position", T2), X2 += Pu.genCssKV("background-position", "".concat(T2, ",top left"))), R2 && (W2 += Pu.genCssKV("background-size", R2), X2 += Pu.genCssKV("background-size", "".concat(R2, ",100%"))), o2 || (i2 ? e3._inheritNodes(t3).forEach(function(t4) {
                              Sa(t4, v, V2);
                            }) : F2 ? (m2 += Pu.genCss(F2, X2), e3._inheritNodes(t3).forEach(function(t4) {
                              Sa(t4, v, V2);
                            })) : Au.push(t3, X2, function(t4) {
                              var e4 = [t4.elOld];
                              t4.el !== t4.elOld && e4.push(t4.el), e4.forEach(function(t5) {
                                vu(t5).forEach(function(t6) {
                                  Sa(t6, v, V2);
                                });
                              });
                            }))) : !V2 || A2 || o2 || i2 || (X2 = Pu.genCssKV("background-image", "linear-gradient(".concat(V2, ", ").concat(V2, ")")), F2 ? m2 += Pu.genCss(F2, X2) : Au.push(t3, X2));
                          }
                          if (!C2) {
                            var K2 = wa(t3, h) || Ma.defaultLightTextColor;
                            W2 += Pu.genCssKV("color", K2), e3._inheritNodes(t3).forEach(function(t4) {
                              Sa(t4, f, K2);
                            });
                          }
                        }
                      }
                      (u3 || o2) && (!n2 && !o2 && !i2 && O.test(a4) && da(t3, _u({}, c2, a4.replace(O, ""))), k3 ? i2 ? D3 && /^background/.test(c2) && !j.test(s3) && (e3._updateBgWithGradient(D3, t3, "", r2, n2, o2), Sa(t3, g, D3)) : o2 || (F2 ? (m2 += Pu.genCss(F2, Pu.genCssKV(c2, s3)), D3 && /^background/.test(c2) && !j.test(s3) && (l2 += e3._updateBgWithGradient(D3, t3, F2, r2, n2, o2, L3))) : Au.push(t3, Pu.genCssKV(c2, s3), function(i3) {
                        D3 && /^background/.test(c2) && !j.test(s3) && (l2 += e3._updateBgWithGradient(D3, t3, i3.className, r2, n2, o2, L3), Sa(t3, g, D3));
                      })) : ("color" === c2 && (G2 = false, Pu.unwatch("color")), W2 += Pu.genCssKV(c2, !u3 && o2 ? ya(t3, c2) : s3)));
                    });
                  }), G2 && (W2 += Pu.genCssKV("color", ya(t3, "color") || wa(t3, f) || Ma.defaultDarkTextColor), Pu.unwatch("color")), W2 && !i2 && (L2 || (L2 = "".concat(u).concat(this._idx++), ma(t3, L2)), l2 += W2 ? Pu.genCss(L2, W2) : ""), l2 += m2, n2 || !function(t4) {
                    return (t4.textContent || "").replace(/\s/g, "").length > 0;
                  }(t3) || o2 || i2 || (Ma.delayBgJudge ? Cu.push(t3) : Au.contains(t3, function(t4) {
                    var e4;
                    l2 += Pu.genCss(t4.className, t4.cssKV), null === (e4 = t4.cb) || void 0 === e4 || e4.call(t4, t4);
                  }));
                }
                if (!i2) {
                  var H2 = Ra.AFTER_CONVERT_NODE;
                  n2 ? H2 = Ra.AFTER_CONVERT_NODE_BY_UPDATE_STYLE : o2 && (H2 = Ra.AFTER_CONVERT_NODE_BY_RESET), ku.emit(H2, t3);
                }
                return l2;
              } }, { key: "adjustBackgroundBrightness", value: function(t3, e3) {
                var r2 = qi(t3);
                if (null === r2) return null;
                var n2 = na([e3, r2]);
                if (null === n2) return null;
                var o2 = Yi(n2), i2 = Ui(n2), a2 = ia(o2), u2 = n2;
                return this._isInvertGrayColor(n2) ? u2 = Xi(0, 0, Math.min(100, 100 + this._defaultDarkBgColorHslBrightness - i2[2]), i2[3]) : a2 > 190 ? u2 = aa(190, o2) : i2[2] < 22 && (i2[2] = 22, u2 = Xi(i2[0], i2[1], i2[2], i2[3])), oa(u2, e3, null === r2.alpha ? 1 : r2.alpha);
              } }, { key: "adjustTextBrightness", value: function(t3, e3, r2) {
                var n2 = qi(t3), o2 = qi(e3);
                if (null === n2 || null === o2) return null;
                var i2 = (null == r2 ? void 0 : r2.alpha) || (null === n2.alpha ? 1 : n2.alpha), a2 = r2 ? n2 : na([o2, n2]);
                if (null === a2) return null;
                var u2 = Yi(a2), c2 = Ui(a2), s2 = ia(u2), l2 = (null == r2 ? void 0 : r2.bgColorPerceivedBrightness) || ia(Yi(o2)), f2 = Math.abs(l2 - s2);
                return s2 >= 250 ? r2 ? oa(n2, o2, i2) : n2 : f2 > this._maxLimitOffsetBrightness && l2 <= this._defaultDarkBgColorBrightness + 2 ? oa(aa(this._maxLimitOffsetBrightness + l2, u2), o2, i2) : f2 >= 65 ? r2 ? oa(n2, o2, i2) : n2 : l2 >= 100 ? c2[2] > 50 ? (c2[2] = 90 - c2[2], this.adjustTextBrightness(Xi(c2[0], c2[1], c2[2], c2[3]), o2, { alpha: i2, bgColorPerceivedBrightness: l2 })) : oa(aa(Math.min(this._maxLimitOffsetBrightness, l2 - 65), u2), o2, i2) : c2[2] <= 40 ? (c2[2] = 90 - c2[2], this.adjustTextBrightness(Xi(c2[0], c2[1], c2[2], c2[3]), o2, { alpha: i2, bgColorPerceivedBrightness: l2 })) : oa(aa(Math.min(this._maxLimitOffsetBrightness, l2 + 65), u2), o2, i2);
              } }, { key: "getContrast", value: function(t3, e3) {
                var r2 = qi(t3), n2 = qi(e3);
                return r2 && n2 ? function(t4, e4) {
                  var r3 = ta(Yi(t4)), n3 = ta(Yi(e4));
                  return (Math.max(r3, n3) + 0.05) / (Math.min(r3, n3) + 0.05);
                }(r2, n2) : 0;
              } }, { key: "reset", value: function() {
                this._idx = 0, this._defaultDarkTextColorRgb = [0, 0, 0, 0], this._defaultDarkBgColorRgb = [0, 0, 0, 0], this._defaultDarkBgColorHSL = [], this._defaultDarkTextColorBrightness = 0, this._defaultDarkBgColorBrightness = 0, this._defaultDarkBgColorHslBrightness = 0, this._maxLimitOffsetBrightness = 0, this.isDarkmode = false;
              } }]);
            }(), ku = new Ya(), Cu = new Ka("".concat(u, "text__")), Au = new ou("".concat(u, "bg__")), Pu = new pu(), Tu = new bu(), Ru = new ju();
            function Bu(t3, e3) {
              (null == e3 || e3 > t3.length) && (e3 = t3.length);
              for (var r2 = 0, n2 = Array(e3); r2 < e3; r2++) n2[r2] = t3[r2];
              return n2;
            }
            var Iu = new RegExp("".concat(u, "[^ ]+"), "g"), Du = null, Lu = function(t3) {
              var e3 = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : { type: "dom" };
              if (e3.force && (Pu.isFinish = false), !Pu.isFinish) try {
                if (Ma.mode) Ru.isDarkmode = "dark" === Ma.mode;
                else {
                  if (!t3) return;
                  Ru.isDarkmode = t3.matches;
                }
                var r2, n2;
                "dom" === e3.type ? (Ru.isDarkmode && (null === (r2 = Ma.begin) || void 0 === r2 || r2.call(Ma, Tu.hasDelay())), Array.prototype.forEach.call(Tu.get(), function(t4) {
                  if (Ru.isDarkmode) {
                    var e4 = ga(t4);
                    e4 && function(t5, e5) {
                      null === pa.setClass ? t5.setAttribute("class", e5) : pa.setClass(t5, ha(e5));
                    }(t4, e4.replace(Iu, ""));
                  }
                  if (Ru.isDarkmode || ku.length) if (Ma.needJudgeFirstPage) {
                    var r3 = t4.getBoundingClientRect(), n3 = r3.top, o3 = r3.bottom;
                    if (n3 <= 0 && o3 <= 0) Pu.addCss(Ru.convert(t4));
                    else if (n3 > 0 && n3 < m || o3 > 0 && o3 < m) Tu.addFirstPageNode(t4), Pu.addCss(Ru.convert(t4), true);
                    else {
                      var i2;
                      Ma.needJudgeFirstPage = false, Pu.writeStyle(true), Tu.showFirstPageNodes(), null === (i2 = Ma.showFirstPage) || void 0 === i2 || i2.call(Ma), Pu.addCss(Ru.convert(t4));
                    }
                  } else Pu.addCss(Ru.convert(t4));
                }), ku.loopTimes++) : "bg" === e3.type && Ru.isDarkmode && Cu.forEach(function(t4) {
                  return Au.contains(t4, function(t5) {
                    Pu.addCss(Pu.genCss(t5.className, t5.cssKV)), "function" == typeof t5.cb && t5.cb(t5);
                    var e4 = [t5.elOld];
                    t5.elOld !== t5.el && e4.push(t5.el), e4.forEach(function(t6) {
                      var e5, r3, n3, o3, i2, a2, u2 = [[f, null !== (e5 = wa(t6, f)) && void 0 !== e5 ? e5 : null], [p, null !== (r3 = wa(t6, p)) && void 0 !== r3 ? r3 : null], [h, null !== (n3 = wa(t6, h)) && void 0 !== n3 ? n3 : null], [y, null !== (o3 = wa(t6, y)) && void 0 !== o3 ? o3 : null], [d, null !== (i2 = wa(t6, d)) && void 0 !== i2 ? i2 : null], [v, null !== (a2 = wa(t6, v)) && void 0 !== a2 ? a2 : null]], c2 = vu(t6, true);
                      c2.forEach(function(t7) {
                        u2.forEach(function(e6) {
                          var r4 = function(t8, e7) {
                            return function(t9) {
                              if (Array.isArray(t9)) return t9;
                            }(t8) || function(t9, e8) {
                              var r5 = null == t9 ? null : "undefined" != typeof Symbol && t9[Symbol.iterator] || t9["@@iterator"];
                              if (null != r5) {
                                var n5, o5, i3, a3, u3 = [], c3 = true, s2 = false;
                                try {
                                  if (i3 = (r5 = r5.call(t9)).next, 0 === e8) {
                                    if (Object(r5) !== r5) return;
                                    c3 = false;
                                  } else for (; !(c3 = (n5 = i3.call(r5)).done) && (u3.push(n5.value), u3.length !== e8); c3 = true) ;
                                } catch (t10) {
                                  s2 = true, o5 = t10;
                                } finally {
                                  try {
                                    if (!c3 && null != r5.return && (a3 = r5.return(), Object(a3) !== a3)) return;
                                  } finally {
                                    if (s2) throw o5;
                                  }
                                }
                                return u3;
                              }
                            }(t8, e7) || function(t9, e8) {
                              if (t9) {
                                if ("string" == typeof t9) return Bu(t9, e8);
                                var r5 = {}.toString.call(t9).slice(8, -1);
                                return "Object" === r5 && t9.constructor && (r5 = t9.constructor.name), "Map" === r5 || "Set" === r5 ? Array.from(t9) : "Arguments" === r5 || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(r5) ? Bu(t9, e8) : void 0;
                              }
                            }(t8, e7) || function() {
                              throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
                            }();
                          }(e6, 2), n4 = r4[0], o4 = r4[1];
                          null === o4 ? Oa(t7, n4) : Sa(t7, n4, o4);
                        });
                      }), c2.forEach(function(t7) {
                        Pu.addCss(Ru.convert(t7, void 0, false, true));
                      });
                    });
                  });
                }), (Ma.needJudgeFirstPage || !Ma.needJudgeFirstPage && !Tu.showFirstPage) && (null === (n2 = Ma.showFirstPage) || void 0 === n2 || n2.call(Ma)), Pu.writeStyle(), Tu.emptyFirstPageNodes(), Ru.isDarkmode || (Ma.needJudgeFirstPage = false, Ma.delayBgJudge = false, null === Ma.container && "dom" === e3.type && Tu.length && Tu.delay());
              } catch (t4) {
                var o2;
                console.log("An error occurred when running the dark mode conversion algorithm\n", t4), null === (o2 = Ma.error) || void 0 === o2 || o2.call(Ma, t4);
              }
            };
            function Fu(t3) {
              var e3 = arguments.length > 2 ? arguments[2] : void 0;
              Nu(arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : {}), Tu.set(t3), e3 && t3.length && Ru.rebuildAncestorExpando(t3, e3), Lu(Du, { force: true, type: "dom" });
            }
            function Nu() {
              var t3 = arguments.length > 0 && void 0 !== arguments[0] ? arguments[0] : {};
              if (Ma.hasInit) console.log("Dark Mode can only be initialized once");
              else {
                Ma.hasInit = true;
                var e3 = Ma.whitelist.tagName, r2 = Ma.whitelist.attribute;
                t3.whitelist && (t3.whitelist.tagName instanceof Array && t3.whitelist.tagName.forEach(function(t4) {
                  t4 = t4.toUpperCase(), -1 === e3.indexOf(t4) && e3.push(t4);
                }), t3.whitelist.attribute instanceof Array && t3.whitelist.attribute.forEach(function(t4) {
                  -1 === r2.indexOf(t4) && r2.push(t4);
                })), t3.mode && ["dark", "light"].indexOf(t3.mode) > -1 && (Ma.set("string", t3, "mode"), "dark" === t3.mode && ma(document.getElementsByTagName("html")[0], l)), Ma.set("function", t3, "begin"), Ma.set("function", t3, "showFirstPage"), Ma.set("function", t3, "error"), Ma.set("boolean", t3, "needJudgeFirstPage"), Ma.set("boolean", t3, "delayBgJudge"), Ma.set("boolean", t3, "noEmit"), Ma.set("dom", t3, "container"), Ma.set("string", t3, "cssSelectorsPrefix"), Ma.setDefaultColor(t3), Ma.set("function", t3, "getStyle"), Ma.set("function", t3, "setStyle"), Ma.set("function", t3, "getClass"), Ma.set("function", t3, "setClass"), Ma.set("function", t3, "getAttr"), Ma.set("function", t3, "setAttr"), Ru.init(), Ma.mode || Du || !window.matchMedia || (Du = window.matchMedia(a)).addListener(Lu);
              }
            }
            function zu(t3) {
              Tu.set(t3), null !== Ma.container && (Au.update(t3), Cu.update(t3)), Lu(Du, { force: true, type: "bg" });
            }
            function Wu(t3, e3) {
              Pu.isFinish && (Pu.addCss(Ru.convert(t3, e3 ? Object.keys(e3).map(function(t4) {
                return [t4, e3[t4]];
              }) : void 0, true)), Pu.writeStyle());
            }
            function Gu(t3, e3) {
              return Ru.getContrast(t3, e3);
            }
            function Hu(t3) {
              var e3 = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : Ma.defaultDarkBgColor;
              if (!Ma.hasInit) return console.warn("Dark Mode should be initialized by calling `init()` or `run()` before using `getDmBgColor()`"), null;
              var r2 = Ru.adjustBackgroundBrightness(t3, e3);
              return r2 ? Ki(r2) : null;
            }
            function qu(t3) {
              var e3 = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : Ma.defaultDarkBgColor;
              if (!Ma.hasInit) return console.warn("Dark Mode should be initialized by calling `init()` or `run()` before using `getDmFontColor()`"), null;
              var r2 = Ru.adjustTextBrightness(t3, e3);
              return r2 ? Ki(r2) : null;
            }
            function $u(t3) {
              return Ki(t3);
            }
            function Yu(t3) {
              t3.forEach(function(t4) {
                return ku.extend(t4);
              });
            }
            function Uu(t3) {
              Ma.reset(), ku.reset(), Cu.reset(), Au.reset(), Pu.reset(), Tu.reset(), Ru.reset(), ba(document.getElementsByTagName("html")[0], l), Du && (Du.removeListener(Lu), Du = null), null == t3 || t3.forEach(function(t4) {
                Oa(t4, f), Oa(t4, p), Oa(t4, h), Oa(t4, y), Oa(t4, d), Oa(t4, g), Oa(t4, v);
              });
            }
            function Ju(t3, e3, r2) {
              return function(t4) {
                for (var e4 = arguments.length > 1 && void 0 !== arguments[1] ? arguments[1] : {}, r3 = arguments.length > 2 ? arguments[2] : void 0, n2 = (e4.ignoreRules || "").split(/\s+/).filter(Boolean), o2 = document.createTreeWalker(t4, NodeFilter.SHOW_ELEMENT, function(t5) {
                  return t5 instanceof HTMLElement ? "none" === ya(t5, "display") || j.test(ya(t5, "backgroundImage") || "") || j.test(ya(t5, "webkitBorderImage") || ya(t5, "borderImage") || "") || t5 instanceof SVGElement ? NodeFilter.FILTER_REJECT : null != r3 && r3(t5) ? NodeFilter.FILTER_SKIP : NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
                }), i2 = [], a2 = function() {
                  var t5 = o2.currentNode;
                  if (t5 instanceof HTMLElement) {
                    var r4 = n2.concat((t5.dataset.ignoreDm || "").split(/\s+/).filter(Boolean));
                    if (!r4.includes(C.LOW_CONTRAST) && Array.prototype.some.call(t5.childNodes, function(t6) {
                      return 3 === t6.nodeType && t6.nodeValue.replace(/\s/g, "").length;
                    })) {
                      var a3 = Ru.getContrast(wa(t5, f) || Ma.defaultDarkTextColor, wa(t5, p) || Ma.defaultDarkBgColor);
                      a3 < (e4.minContrast || 1.5) && a3 < Ru.getContrast(wa(t5, h) || Ma.defaultLightTextColor, wa(t5, y) || Ma.defaultLightBgColor) && i2.push({ dom: t5, key: "darkmode-low-contrast", violateRules: "\u6587\u5B57\u4E0E\u80CC\u666F\u8272\u5BF9\u6BD4\u5EA6\u592A\u4F4E\uFF08\u53C2\u8003\u6587\u6863#4.1.1\u4F7F\u7528\u5BF9\u6BD4\u5EA6\u9002\u4E2D\u7684\u989C\u8272\uFF09" });
                    }
                    !r4.includes(C.TEXT_BG_GRADIENT) && wa(t5, g) && i2.push({ dom: t5, key: "darkmode-no-gradient", violateRules: "\u6587\u5B57\u80CC\u666F\u5C3D\u91CF\u4E0D\u8981\u4F7F\u7528\u6E10\u53D8\uFF08\u53C2\u8003\u6587\u6863#4.1.2\u5982\u975E\u5FC5\u8981\uFF0C\u6587\u5B57\u80CC\u666F\u5C3D\u91CF\u4E0D\u8981\u4F7F\u7528\u6E10\u53D8\uFF09" }), Ma.whitelist.attribute.some(function(e5) {
                      return t5.hasAttribute(e5);
                    }) && i2.push({ dom: t5, key: "darkmode-whitelist", violateRules: "\u6CE8\u610F\uFF0C\u6B64\u5904\u5305\u542B\u767D\u540D\u5355\u5C5E\u6027\uFF0C\u4F1A\u8DF3\u8FC7darkmode\u7B97\u6CD5\u8F6C\u6362\uFF08\u53C2\u8003\u6587\u6863#4.5.1 \u6307\u5B9A\u8282\u70B9\u8DF3\u8FC7\u7B97\u6CD5\u8F6C\u6362\uFF09" });
                  }
                }; o2.nextNode(); ) a2();
                return i2;
              }(t3, e3, r2);
            }
          }(), n;
        }();
      });
    }
  });

  // engine/index.ts
  var engine_exports = {};
  __export(engine_exports, {
    fixPreViolations: () => fixPreViolations,
    verifyArticleStructure: () => verifyArticleStructure
  });
  var import_mp_darkmode = __toESM(require_darkmode_min(), 1);

  // engine/paragraph.ts
  var blockEleTagName = ["P", "DIV", "SECTION", "LI", "H1", "H2", "H3", "H4", "H5", "H6", "TABLE", "WX-VIEW"];
  var canNotSplitEleClassName = ["js_product_container", "js_blockquote_wrap"];
  var canNotSplitEleTagName = ["BLOCKQUOTE"];
  var selfTagName = ["HR", "IMG"];
  var noRenderEleTagName = ["STYLE", "SCRIPT", "META", "LINK", "TITLE", "HEAD", "NOSCRIPT", "TEMPLATE"];
  function childNodesHasBlockEle(element, opts) {
    if (!element || element.nodeType !== 1) return false;
    for (let i = 0, len = element.children.length; i < len; i++) {
      if (blockEleTagName.indexOf(element.children[i].tagName) !== -1 || opts.getSpan && element.children[i].tagName === "SPAN" && (childNodesHasBlockEle(element.children[i], opts) || element.children[i].querySelector("br") !== null)) {
        return true;
      }
    }
    return false;
  }
  function isNotSplitEle(ele, opts) {
    for (let i = 0; i < canNotSplitEleClassName.length; i++) {
      if (ele.className.indexOf(canNotSplitEleClassName[i]) > -1) return true;
    }
    if (opts.ignoreFlexChildren && ele.style.display === "flex" && (ele.style.flexDirection === "row" || ele.style.flexDirection === "row-reverse") && ele.children.length > 1 || opts.ignoreNotWriteableChildren && (ele.getAttribute("contenteditable") === "false" || ele.childNodes.length === 1 && ele.childNodes[0].getAttribute("contenteditable") === "false")) {
      return true;
    }
    return canNotSplitEleTagName.indexOf(ele.tagName) > -1;
  }
  function getParaList(element, opts, isRoot = true) {
    const children = element.children;
    if (!children.length) return children;
    let child;
    let paragraphList = [];
    for (let i = 0; i < children.length; i++) {
      child = children[i];
      child.isWrapper = void 0;
      if (noRenderEleTagName.indexOf(child.tagName) !== -1) continue;
      if (opts && opts.isMarkNode && opts.isMarkNode(child)) continue;
      if (childNodesHasBlockEle(child, opts) && !isNotSplitEle(child, opts)) {
        paragraphList = paragraphList.concat(getParaList(child, opts, false));
        if (opts.getNestedStructure && child.tagName !== "SPAN") {
          child.isWrapper = true;
          paragraphList.push(child);
        }
      } else if (opts.getSpan && child.querySelector("br") !== null) {
        let pushed = false;
        Array.prototype.forEach.call(child.querySelectorAll("br"), (br) => {
          let currentNode = br;
          let parentNode = br.parentNode;
          while (parentNode.tagName === "SPAN" && currentNode === parentNode.lastChild) {
            currentNode = parentNode;
            parentNode = parentNode.parentNode;
          }
          if (parentNode.tagName === "SPAN" || parentNode.tagName !== "SPAN" && currentNode !== parentNode.lastChild) {
            paragraphList.push(br);
            pushed = true;
          }
        });
        if (child.tagName !== "SPAN") {
          if (pushed === false) {
            paragraphList.push(child);
          } else if (opts.getNestedStructure) {
            child.isWrapper = true;
            paragraphList.push(child);
          }
        }
      } else if (!opts.getSpan || opts.getSpan && child.tagName !== "SPAN" && selfTagName.indexOf(child.tagName) === -1) {
        paragraphList.push(child);
      }
    }
    if (isRoot) {
      let needExecBr = true;
      for (let i = paragraphList.length - 1, c = paragraphList[i]; i >= 0; i--, c = paragraphList[i]) {
        if (c && c.isWrapper) {
          needExecBr = true;
        } else if (c && needExecBr && c.tagName === "BR") {
          needExecBr = false;
          while (c && !c.isWrapper) {
            if (c.nextElementSibling !== null) {
              paragraphList.splice(i + 1, 0, c.nextElementSibling);
              break;
            } else {
              c = c.parentNode;
            }
          }
        }
      }
    }
    return paragraphList;
  }
  getParaList.paragraphStartIdx = 1e6;
  var paragraph_default = getParaList;

  // engine/dom.ts
  var bookmarkPrefix = "_baidu_bookmark_";
  var checktextTagName = "mpchecktext";
  var checktextTmpTagName = "mptmpchecktext";
  var payFilterTagName = "mp-pay-preview-filter";
  function isMarkNode(node) {
    if (!node || !node.tagName) return false;
    const tagName = node.tagName.toLowerCase();
    if (tagName === checktextTagName || tagName === checktextTmpTagName || tagName === payFilterTagName) {
      return true;
    }
    if (node.nodeType === 1 && node.id && new RegExp("^" + bookmarkPrefix, "i").test(node.id)) {
      return true;
    }
    return false;
  }
  var specialTags = /iframe|video|audio|cps|mp|img|animateTransform|hr|path|br|svg|^g$|^a$/i;
  var domUtils = { isMarkNode, specialTags };
  function isEmptyParagraph(element) {
    const html = element.innerHTML.trim();
    return html === "" || /^(\s*<br[^>]*?\s*\/?>\s*)*$/i.test(html) || /^\s*$/.test(html) || /^<span[^>]*\bleaf\b[^>]*>\s*(<br[^>]*>)?\s*<\/span>$/i.test(html);
  }

  // engine/nest.ts
  var getElementChildren = (node) => {
    if (!node || !node.children) return [];
    const children = node.children;
    if (typeof children.item === "function") return children;
    return children.filter((c) => !!c.tagName);
  };
  var hasOtherSignificantContent = (node, excludeChild) => {
    if (!node) return false;
    if (node.childNodes && typeof node.childNodes.item === "function") {
      for (let i = 0; i < node.childNodes.length; i++) {
        const child = node.childNodes[i];
        if (child === excludeChild) continue;
        if (child.nodeType === 3 && child.textContent && child.textContent.trim()) return true;
        if (child.nodeType === 1) return true;
      }
      return false;
    }
    if (node.children && Array.isArray(node.children)) {
      for (let j = 0; j < node.children.length; j++) {
        const c = node.children[j];
        if (c === excludeChild) continue;
        if (!c.tagName && c.data && c.data.trim()) return true;
        if (c.tagName) return true;
      }
      return false;
    }
    return false;
  };
  function deleteNestNode({ root, isNeedDelete = false, isTest = false }) {
    const MAX_STYLE_LEVEL = 15;
    const hasNestedNode = [];
    const willBeDeletedNodes = [];
    const willBeDeletedSet = /* @__PURE__ */ new Set();
    const pushWillBeDeleted = (node) => {
      if (!node || willBeDeletedSet.has(node)) return false;
      willBeDeletedSet.add(node);
      willBeDeletedNodes.push(node);
      return true;
    };
    const getTag = (node) => (node && node.tagName || "").toLowerCase();
    const getStyle = (node) => {
      if (!node) return "";
      if (node.attrs && typeof node.attrs.style === "string") return node.attrs.style;
      if (typeof node.getAttribute === "function") return node.getAttribute("style") || "";
      return "";
    };
    const depth1 = (node) => {
      if (node === null) return;
      if (node.children) {
        node.level = node.parentNode && node.parentNode.level ? node.parentNode.level + 1 : 1;
        if (node.attrs) node.attrs["data-nest-level"] = String(node.level);
        if (typeof node.setAttribute === "function") node.setAttribute("data-nest-level", String(node.level));
        if (node.level >= MAX_STYLE_LEVEL) {
          hasNestedNode.push(node);
          return;
        }
      }
      const children = getElementChildren(node);
      for (let i = 0; i < children.length; i++) depth1(children[i]);
    };
    root.level = 0;
    depth1(root);
    if (hasNestedNode.length > 0 && (isNeedDelete || isTest)) {
      hasNestedNode.forEach((item) => {
        let deleteLevel = MAX_STYLE_LEVEL - 2;
        let currentNode = item;
        let tagList = [];
        let styleDetailList = [];
        let parentStyleDetailList = [];
        const parentHasTag = (tagName) => {
          let result = true;
          if (!tagList.includes(tagName)) {
            tagList.push(tagName);
            result = false;
          }
          return result;
        };
        const parentHasStyle = (str = "", isParentNode = false) => {
          const allStyle = str.split(";");
          let result = true;
          if (isParentNode) {
            allStyle.forEach((s) => {
              if (!parentStyleDetailList.includes(s)) {
                result = false;
                parentStyleDetailList.push(s);
              }
            });
          } else {
            allStyle.forEach((s) => {
              if (!styleDetailList.includes(s) && !parentStyleDetailList.includes(s)) {
                result = false;
                styleDetailList.push(s);
              }
            });
          }
          return result;
        };
        while (deleteLevel) {
          const grandParent = currentNode.parentNode && currentNode.parentNode.parentNode;
          const gpChildren = grandParent ? getElementChildren(grandParent) : [];
          const gpChildrenLen = gpChildren.length;
          if (currentNode.parentNode && grandParent && gpChildrenLen === 1) {
            const nodeTagName = getTag(currentNode.parentNode);
            const nodeStyle = getStyle(currentNode.parentNode);
            if (!parentHasTag(nodeTagName) || parentHasTag(nodeTagName) && !parentHasStyle(nodeStyle, true)) {
              currentNode = currentNode.parentNode;
            } else {
              if (!domUtils.specialTags.test(nodeTagName)) {
                if (!isTest) {
                  const deletedNode = currentNode.parentNode;
                  if (hasOtherSignificantContent(deletedNode, currentNode)) {
                    currentNode = currentNode.parentNode;
                    deleteLevel -= 1;
                    continue;
                  }
                  const grandParentNode = currentNode.parentNode.parentNode;
                  if (grandParentNode.replaceChild) {
                    grandParentNode.replaceChild(currentNode, deletedNode);
                  } else {
                    currentNode.parentNode = grandParentNode;
                    grandParentNode.children[grandParentNode.children.indexOf(deletedNode)] = currentNode;
                  }
                } else {
                  pushWillBeDeleted(currentNode.parentNode);
                  return;
                }
              }
            }
          }
          deleteLevel -= 1;
        }
        currentNode = item;
        const stack = [currentNode];
        while (stack.length) {
          const downNode = stack.pop();
          if (downNode.isNeedEmpty) {
            tagList = [];
            styleDetailList = [];
          }
          const downChildren = getElementChildren(downNode);
          const downChildrenLen = downChildren.length;
          if (downChildrenLen === 1) {
            const child = downChildren[0];
            const childChildren = getElementChildren(child);
            const childChildrenLen = childChildren.length;
            if (childChildrenLen === 1) {
              const grandChild = childChildren[0];
              const gcChildren = getElementChildren(grandChild);
              const gcChildrenLen = gcChildren.length;
              if (gcChildrenLen > 0) {
                const nodeTagName = getTag(child);
                const nodeStyle = getStyle(child);
                if (!parentHasTag(nodeTagName) || parentHasTag(nodeTagName) && !parentHasStyle(nodeStyle)) {
                  stack.push(child);
                } else {
                  if (!domUtils.specialTags.test(nodeTagName)) {
                    if (!isTest) {
                      if (hasOtherSignificantContent(child, childChildren[0])) {
                        stack.push(child);
                        continue;
                      }
                      const tmp = childChildren[0];
                      if (downNode.replaceChild) {
                        downNode.replaceChild(tmp, child);
                      } else {
                        downNode.children[downNode.children.indexOf(child)] = tmp;
                        tmp.parentNode = downNode;
                      }
                      stack.push(downNode);
                    } else {
                      pushWillBeDeleted(child);
                      return;
                    }
                  }
                }
              }
            } else if (childChildrenLen > 1) {
              for (let i = childChildrenLen - 1; i >= 0; i--) {
                childChildren[i].isNeedEmpty = true;
                stack.push(childChildren[i]);
              }
            }
          } else if (downChildrenLen > 1) {
            for (let i = downChildrenLen - 1; i >= 0; i--) {
              downChildren[i].isNeedEmpty = true;
              stack.push(downChildren[i]);
            }
          }
        }
      });
    }
    if (isTest) return willBeDeletedNodes;
  }

  // engine/rules-text.ts
  var propertyRules = {
    "font-family": "\u5F53\u524D\u5185\u5BB9\u4F7F\u7528\u4E86\u81EA\u5B9A\u4E49\u5B57\u4F53\uFF0C\u79FB\u52A8\u7AEF\u53EF\u80FD\u672A\u9884\u88C5\u8BE5\u5B57\u4F53\uFF0C\u5B9E\u9645\u663E\u793A\u6548\u679C\u53EF\u80FD\u4E0E\u9884\u89C8\u4E0D\u4E00\u81F4\uFF0C\u8BF7\u6838\u5B9E\uFF08\u53C2\u8003\u6587\u6863 #3\u3001\u5B57\u4F53\u4F7F\u7528\u89C4\u8303\uFF09",
    "opacity": "\u8BE5\u56FE\u7247 opacity \u503C\u4E3A 0\uFF08\u5B8C\u5168\u900F\u660E\uFF09\uFF0C\u79FB\u52A8\u7AEF\u53EF\u80FD\u65E0\u6CD5\u6B63\u5E38\u663E\u793A\uFF0C\u4E14\u53D1\u5E03\u540E\u65E0\u6CD5\u901A\u8FC7\u540E\u53F0\u66FF\u6362\uFF0C\u8BF7\u786E\u8BA4\u662F\u5426\u7B26\u5408\u9884\u671F\uFF08\u53C2\u8003\u6587\u6863 #1.1 opacity\uFF09",
    "caret-color": "\u5149\u6807\u989C\u8272\uFF08caret-color\uFF09\u88AB\u8BBE\u7F6E\u4E3A\u900F\u660E\uFF0C\u53EF\u80FD\u5BFC\u81F4\u7F16\u8F91\u65F6\u65E0\u6CD5\u5B9A\u4F4D\u5149\u6807\u4F4D\u7F6E\uFF0C\u8BF7\u786E\u8BA4\u662F\u5426\u7B26\u5408\u9884\u671F\uFF08\u53C2\u8003\u6587\u6863 #1.2 caret-color\uFF09",
    "line-height": "\u5F53\u524D\u5185\u5BB9\u884C\u9AD8\uFF08line-height\uFF09\u8FC7\u5C0F\uFF0C\u591A\u884C\u6587\u672C\u53EF\u80FD\u5B58\u5728\u91CD\u53E0\uFF0C\u8BF7\u6838\u5B9E\u9605\u8BFB\u6548\u679C\u662F\u5426\u6B63\u5E38\uFF08\u53C2\u8003\u6587\u6863 #1.3 line-height\uFF09",
    "text-align": "\u6587\u672C\u5BF9\u9F50\u5C5E\u6027\u4F7F\u7528\u4E86 start \u6216 end\uFF0C\u4E14\u4E0E\u5916\u5C42\u5BB9\u5668\u7684\u5BF9\u9F50\u65B9\u5F0F\u4E0D\u4E00\u81F4\uFF0C\u4E0D\u540C\u7EC8\u7AEF\u89E3\u6790\u5DEE\u5F02\u4F1A\u5BFC\u81F4\u5BF9\u9F50\u6548\u679C\u4E0D\u7EDF\u4E00\uFF0C\u8BF7\u6838\u5B9E\u5404\u7AEF\u663E\u793A\u662F\u5426\u4E00\u81F4\uFF08\u53C2\u8003\u6587\u6863 #1.6 text-align\uFF09",
    "height": "\u8BE5\u5BB9\u5668 height \u503C\u4E3A 0\uFF0C\u53EF\u80FD\u5BFC\u81F4\u79FB\u52A8\u7AEF\u5185\u5BB9\u663E\u793A\u5F02\u5E38\u6216\u4E0D\u53EF\u89C1\uFF0C\u8BF7\u6838\u5B9E\u662F\u5426\u7B26\u5408\u9884\u671F\uFF08\u53C2\u8003\u6587\u6863 #1.5.1 height:0\uFF09",
    "width": "\u5F53\u524D\u5185\u5BB9\u5B58\u5728\u7279\u6B8A\u6392\u7248\uFF0C\u53EF\u80FD\u5728\u4E0D\u540C\u5C4F\u5E55\u4E0B\u51FA\u73B0\u5C45\u4E2D\u4E0D\u4E00\u81F4\u3001\u5BBD\u5EA6\u5DEE\u5F02\u6216\u6EA2\u51FA\u95EE\u9898\uFF0C\u8BF7\u6838\u5B9E\u663E\u793A\u662F\u5426\u6B63\u5E38\uFF08\u53C2\u8003\u6587\u6863 #1.4 width\uFF09",
    "animate-begin": "\u8BE5\u52A8\u753B begin \u5305\u542B touchstart \u89E6\u6478\u4E8B\u4EF6\uFF0C\u4F46\u672A\u5305\u542B click \u70B9\u51FB\u4E8B\u4EF6\uFF0CPC \u7AEF\u53EF\u80FD\u65E0\u6CD5\u901A\u8FC7\u9F20\u6807\u89E6\u53D1\u64AD\u653E\uFF0C\u8BF7\u786E\u8BA4\u4EA4\u4E92\u662F\u5426\u7B26\u5408\u9884\u671F\uFF08\u53C2\u8003\u6587\u6863 #1.7 begin\uFF09",
    "height-nodisplay": "\u5185\u5BB9\u5B9E\u9645\u9AD8\u5EA6\u8D85\u51FA\u5BB9\u5668\u8BBE\u5B9A\u7684 height \u9650\u5236\uFF0C\u6EA2\u51FA\u90E8\u5206\u53EF\u80FD\u5728\u79FB\u52A8\u7AEF\u88AB\u88C1\u5207\uFF0C\u8BF7\u6838\u5B9E\u663E\u793A\u662F\u5426\u6B63\u5E38\uFF08\u53C2\u8003\u6587\u6863 #1.5.2 \u5185\u5BB9\u6EA2\u51FA\u5BB9\u5668\uFF09",
    "line-height-overlapping": "\u884C\u95F4\u8DDD\uFF08line-height\uFF09\u8BBE\u7F6E\u8F83\u5C0F\uFF0C\u591A\u884C\u6587\u672C\u53EF\u80FD\u5B58\u5728\u91CD\u53E0\uFF0C\u8BF7\u6838\u5B9E\u9605\u8BFB\u6548\u679C\u662F\u5426\u6B63\u5E38\uFF08\u53C2\u8003\u6587\u6863 #1.3 line-height\uFF09",
    "nest-level": "\u5F53\u524D\u5185\u5BB9 DOM \u5D4C\u5957\u5C42\u7EA7\u8F83\u6DF1\uFF0C\u5B58\u5728\u5197\u4F59\u7684\u91CD\u590D\u5D4C\u5957\u7ED3\u6784\uFF0C\u53EF\u80FD\u5F71\u54CD\u6E32\u67D3\u8868\u73B0\uFF0C\u8BF7\u6838\u5B9E\uFF08\u53C2\u8003\u6587\u6863 #2.1 \u5D4C\u5957\u5C42\u7EA7\u9650\u5236\uFF09",
    // Reserved copy: this rule has no spec chapter or CLI implementation yet.
    "redundant-node": "\u5F53\u524D\u5185\u5BB9\u5B58\u5728\u5927\u91CF\u7A7A\u767D\u5B50\u8282\u70B9\uFF08\u5B50\u8282\u70B9\u6570 > 20 \u4E14\u7A7A\u8282\u70B9\u6570 > 15\uFF09\uFF0C\u8FD9\u4E9B\u5197\u4F59\u7A7A\u8282\u70B9\u4F1A\u88AB\u7F16\u8F91\u5668\u81EA\u52A8\u5220\u9664\uFF0C\u8BF7\u6838\u5B9E\u662F\u5426\u7B26\u5408\u9884\u671F",
    "node-leaf": "\u7EC4\u4EF6\u5BB9\u5668\uFF08section[nodeleaf]\uFF09\u5185\u90E8\u7ED3\u6784\u53EF\u80FD\u4E0D\u7B26\u5408\u89C4\u8303\uFF0C\u8BE5\u5BB9\u5668\u4EC5\u5141\u8BB8\u5305\u542B\u5B98\u65B9\u6307\u5B9A\u7684\u7279\u5B9A\u7EC4\u4EF6\u6216 img \u56FE\u7247\u5143\u7D20\uFF0C\u8BF7\u6838\u5B9E\uFF08\u53C2\u8003\u6587\u6863 #2.3 section[nodeleaf] \u8282\u70B9\u89C4\u8303\uFF09",
    "span-leaf": "\u884C\u5185\u5BB9\u5668\uFF08span[leaf]\uFF09\u4E2D\u68C0\u6D4B\u5230\u5757\u7EA7\u5B50\u5143\u7D20\uFF0C\u8BE5\u5BB9\u5668\u4EC5\u5141\u8BB8\u5305\u542B\u6587\u672C\u6216\u884C\u5185\u5143\u7D20\uFF08\u5982 span\u3001strong\u3001\u94FE\u63A5\u53CA\u884C\u5185\u56FE\u7247\u7B49\uFF09\uFF0C\u8BF7\u6838\u5B9E\u7ED3\u6784\u662F\u5426\u6B63\u786E\uFF08\u53C2\u8003\u6587\u6863 #2.2 span[leaf] \u8282\u70B9\u89C4\u8303\uFF09",
    "pre": "\u5F53\u524D pre \u6807\u7B7E\u5185\u7684\u5185\u5BB9\u8D85\u51FA\u5BB9\u5668\u5BBD\u5EA6\uFF0C\u4E14\u672A\u542F\u7528\u6A2A\u5411\u6EDA\u52A8\uFF0C\u79FB\u52A8\u7AEF\u53EF\u80FD\u65E0\u6CD5\u5B8C\u6574\u9605\u8BFB\uFF0C\u8BF7\u6838\u5B9E\u663E\u793A\u662F\u5426\u6B63\u5E38\uFF08\u53C2\u8003\u6587\u6863 #1.8 pre \u6807\u7B7E\uFF09",
    "darkmode-low-contrast": "\u6587\u5B57\u4E0E\u80CC\u666F\u8272\u5BF9\u6BD4\u5EA6\u592A\u4F4E\uFF08\u53C2\u8003\u6587\u6863#4.1.1\u4F7F\u7528\u5BF9\u6BD4\u5EA6\u9002\u4E2D\u7684\u989C\u8272\uFF09",
    "darkmode-no-gradient": "\u6587\u5B57\u80CC\u666F\u5C3D\u91CF\u4E0D\u8981\u4F7F\u7528\u6E10\u53D8\uFF08\u53C2\u8003\u6587\u6863#4.1.2\u5982\u975E\u5FC5\u8981\uFF0C\u6587\u5B57\u80CC\u666F\u5C3D\u91CF\u4E0D\u8981\u4F7F\u7528\u6E10\u53D8\uFF09"
  };
  var WIDTH_DETAIL_RULES = {
    "\u5C45\u4E2D\u5E03\u5C40\u4E0D\u4E00\u81F4": "\u5F53\u524D\u5143\u7D20\u5728\u4E0D\u540C\u5C4F\u5E55\u5BBD\u5EA6\u4E0B\u5C45\u4E2D\u72B6\u6001\u4E0D\u4E00\u81F4\uFF08\u90E8\u5206\u5C4F\u5E55\u5C45\u4E2D\u3001\u90E8\u5206\u4E0D\u5C45\u4E2D\uFF09\uFF0C\u901A\u5E38\u7531\u56FA\u5B9A px \u5BBD\u5EA6\u6216\u5916\u8FB9\u8DDD\u504F\u79FB\u5F15\u8D77\uFF0C\u79FB\u52A8\u7AEF\u663E\u793A\u6548\u679C\u53EF\u80FD\u4E0E\u7F16\u8F91\u5668\u9884\u89C8\u4E0D\u4E00\u81F4\uFF0C\u8BF7\u6838\u5B9E\uFF08\u53C2\u8003\u6587\u6863 #1.4.1 \u5C45\u4E2D\u5E03\u5C40\u4E0D\u4E00\u81F4\uFF09",
    "\u5B58\u5728\u6EA2\u51FA\u95EE\u9898": "\u5F53\u524D\u5143\u7D20\u5BBD\u5EA6\u8D85\u51FA\u5BB9\u5668\u8FB9\u754C\uFF0C\u79FB\u52A8\u7AEF\u53EF\u80FD\u51FA\u73B0\u6C34\u5E73\u6EDA\u52A8\u6216\u5185\u5BB9\u88AB\u88C1\u5207\uFF0C\u5E38\u89C1\u539F\u56E0\u5305\u62EC\u56FA\u5B9A\u5BBD\u5EA6\u8FC7\u5927\u3001margin/padding \u504F\u79FB\u3001transform \u4F4D\u79FB\u7B49\uFF0C\u8BF7\u6838\u5B9E\u663E\u793A\u662F\u5426\u6B63\u5E38\uFF08\u53C2\u8003\u6587\u6863 #1.4.2 \u5B58\u5728\u6EA2\u51FA\u95EE\u9898\uFF09",
    "\u4E0D\u540C\u5C4F\u5E55\u4E0B\u5BBD\u5EA6\u5DEE\u5F02": "\u5F53\u524D\u5143\u7D20\u5728\u4E0D\u540C\u5C4F\u5E55\u5BBD\u5EA6\u4E0B\u6E32\u67D3\u5BBD\u5EA6\u5DEE\u5F02\u8F83\u5927\uFF0C\u4E14\u5360\u7236\u5BB9\u5668\u7684\u6BD4\u4F8B\u4E5F\u4E0D\u4E00\u81F4\uFF0C\u901A\u5E38\u7531\u56FA\u5B9A px \u5BBD\u5EA6\u672A\u505A\u54CD\u5E94\u5F0F\u9002\u914D\u5F15\u8D77\uFF0C\u8BF7\u6838\u5B9E\u663E\u793A\u662F\u5426\u6B63\u5E38\uFF08\u53C2\u8003\u6587\u6863 #1.4.3 \u4E0D\u540C\u5C4F\u5E55\u4E0B\u5BBD\u5EA6\u5DEE\u5F02\uFF09"
  };

  // engine/layout.ts
  var DEFAULT_SCREENS = [
    { width: 585, style: { width: "585px" } },
    { width: 677, style: { width: "677px" } },
    { width: 375, style: { width: "375px" } }
  ];
  function removeLayoutSandbox(sandbox) {
    if (!sandbox || typeof sandbox.remove !== "function") {
      return;
    }
    if (sandbox.__debugSandbox) {
      console.log("[LayoutSandbox] \u8C03\u8BD5\u6A21\u5F0F\uFF1Asandbox \u4FDD\u7559\u5728 DOM \u91CC\uFF0C\u4FBF\u4E8E\u6392\u67E5");
      return;
    }
    if (sandbox.__selfDestructTimer) {
      clearTimeout(sandbox.__selfDestructTimer);
      sandbox.__selfDestructTimer = null;
    }
    try {
      if (sandbox.parentNode) {
        sandbox.parentNode.removeChild(sandbox);
      }
    } catch (e) {
    }
  }
  function createLayoutSandbox(htmlString, options) {
    const sandbox = document.createElement("div");
    sandbox.id = "test";
    sandbox.className = "rich_media_content";
    const debugSandbox = (options == null ? void 0 : options.debugSandbox) === true;
    if (debugSandbox) {
      Object.assign(sandbox.style, {
        position: "absolute",
        zIndex: "10000",
        border: "2px dashed red",
        background: "#fff",
        boxSizing: "border-box",
        color: "rgba(0, 0, 0, 0.9)",
        fontSize: "var(--articleFontsize)",
        overflow: "hidden",
        textAlign: "justify"
      });
      sandbox.__debugSandbox = true;
    } else {
      Object.assign(sandbox.style, {
        position: "fixed",
        left: "-9999px",
        top: "-9999px",
        visibility: "hidden",
        pointerEvents: "none",
        zIndex: "-1",
        boxSizing: "border-box",
        color: "rgba(0, 0, 0, 0.9)",
        fontSize: "var(--articleFontsize)",
        overflow: "hidden",
        textAlign: "justify"
      });
      sandbox.__selfDestructTimer = setTimeout(() => {
        if (sandbox.parentNode) {
          console.warn("[LayoutSandbox] \u8D85\u65F6\u81EA\u6BC1\uFF0C\u53EF\u80FD removeLayoutSandbox \u672A\u6B63\u5E38\u6267\u884C");
          sandbox.parentNode.removeChild(sandbox);
        }
      }, 1e4);
    }
    if (!document.getElementById("rich-media-styles")) {
      const style = document.createElement("style");
      style.id = "rich-media-styles";
      style.textContent = `
      .rich_media_content * {
        max-width: 100% !important;
        box-sizing: border-box !important;
        -webkit-box-sizing: border-box !important;
        word-wrap: break-word !important;
      }
    `;
      document.head.appendChild(style);
    }
    document.body.appendChild(sandbox);
    sandbox.innerHTML = htmlString;
    return sandbox;
  }
  function waitForImagesToLoad(sandbox, timeoutMs = 5e3) {
    return __async(this, null, function* () {
      const imgs = Array.from(sandbox.querySelectorAll("img")).filter((img) => {
        const cls = (img.className || "").toString();
        if (cls.includes("ProseMirror-separator")) return false;
        if (img.getAttribute && Number.isFinite(parseFloat(img.getAttribute("data-w")))) return false;
        if (!img.getAttribute("src")) return false;
        return true;
      });
      if (!imgs.length) return;
      const settled = imgs.map((img) => {
        if (img.complete) return Promise.resolve();
        return new Promise((resolve) => {
          const done = () => resolve();
          img.addEventListener("load", done, { once: true });
          img.addEventListener("error", done, { once: true });
          img.addEventListener("DOMNodeRemoved", done, { once: true });
        });
      });
      yield Promise.race([
        Promise.all(settled),
        new Promise((resolve) => setTimeout(resolve, timeoutMs))
      ]);
    });
  }
  function getShellHTML(el) {
    if (!el || typeof el.cloneNode !== "function") return "";
    const clone = el.cloneNode(false);
    clone.removeAttribute("data-blockidx");
    clone.removeAttribute("data-violation-id");
    const tmp = document.createElement("div");
    tmp.appendChild(clone);
    return tmp.innerHTML;
  }
  function getCleanOuterHTML(el) {
    if (!el || typeof el.cloneNode !== "function") return "";
    const clone = el.cloneNode(true);
    clone.removeAttribute("data-blockidx");
    clone.removeAttribute("data-violation-id");
    clone.querySelectorAll("[data-blockidx]").forEach((n) => n.removeAttribute("data-blockidx"));
    clone.querySelectorAll("[data-violation-id]").forEach((n) => n.removeAttribute("data-violation-id"));
    const tmp = document.createElement("div");
    tmp.appendChild(clone);
    return tmp.innerHTML;
  }
  function hasWidthVariance(screenFindings, tolerance = 10, ratioTolerance = 0.2, debug = false) {
    if (!screenFindings.length) return { isValid: true, rules: "" };
    const isOverflowOnly = screenFindings[0].overflowOnly;
    const baseWidth = screenFindings[0].computedWidth;
    const baseRatio = screenFindings[0].widthRatio;
    const baseOverflowing = screenFindings[0].isOverflowing;
    const hasWidthDiff = screenFindings.some((f) => Math.abs(f.computedWidth - baseWidth) > tolerance);
    const isNormalResponsive = hasWidthDiff && screenFindings.every((f) => {
      const sameAsBase = Math.abs(f.computedWidth - baseWidth) <= tolerance;
      const filledScreen = Math.abs(f.widthRatio - 1) < 0.1;
      return sameAsBase || filledScreen;
    });
    const dynamicRatioTolerance = screenFindings.some((f) => f.widthRatio === 1) ? 0 : ratioTolerance;
    const hasRatioDiff = screenFindings.some((f) => Math.abs(f.widthRatio - baseRatio) > dynamicRatioTolerance);
    const hasOverflowDiff = screenFindings.some((f) => f.isOverflowing !== baseOverflowing);
    if (isOverflowOnly) {
      const isActuallyOverflowing = screenFindings.some((f) => f.isOverflowing);
      return { isValid: !isActuallyOverflowing, rules: isActuallyOverflowing ? "\u5B58\u5728\u6EA2\u51FA\u95EE\u9898" : "" };
    }
    const hasCenterInconsistency = screenFindings.some((f) => f.isHorizontallyCentered) && screenFindings.some((f) => !f.isHorizontallyCentered);
    const rulesList = [];
    if (hasWidthDiff && hasRatioDiff && !isNormalResponsive) rulesList.push("\u4E0D\u540C\u5C4F\u5E55\u4E0B\u5BBD\u5EA6\u5DEE\u5F02");
    if (hasCenterInconsistency) rulesList.push("\u5C45\u4E2D\u5E03\u5C40\u4E0D\u4E00\u81F4");
    if (hasOverflowDiff) rulesList.push("\u5B58\u5728\u6EA2\u51FA\u95EE\u9898");
    const isValid = rulesList.length === 0;
    const rules = rulesList.join("\uFF1B");
    if (debug) {
      console.log("[DEBUG hasWidthVariance]", {
        screenCount: screenFindings.length,
        widths: screenFindings.map((f) => `${f.screenWidth}\u2192${f.computedWidth}(ratio=${f.widthRatio.toFixed(3)})`),
        centered: screenFindings.map((f) => `${f.screenWidth}\u2192${f.isHorizontallyCentered}`),
        overflow: screenFindings.map((f) => `${f.screenWidth}\u2192${f.isOverflowing}`),
        hasWidthDiff,
        isNormalResponsive,
        hasRatioDiff,
        hasOverflowDiff,
        hasCenterInconsistency,
        isValid,
        rules: rules || "(\u65E0)"
      });
    }
    return { isValid, rules };
  }
  function hasLineHeightOverlapping(screenFindings) {
    if (!screenFindings.length) return { isValid: true };
    return { isValid: !screenFindings.some((f) => f.isOverlapping) };
  }
  var MAX_DEPTH = 10;
  function findHeightAncestor(chain) {
    for (let i = 0; i < chain.length; i++) {
      const el = chain[i];
      if (!el || typeof el.getAttribute !== "function") continue;
      const styleStr = el.getAttribute("style");
      if (!styleStr) continue;
      const heightMatch = styleStr.match(/(^|;)\s*height\s*:\s*([^;]+)/i);
      if (heightMatch && !/^auto$/i.test(heightMatch[2].trim())) return el;
    }
    return null;
  }
  function checkChildHeightOverflow(parentElement, parentRect, depth = 0, ancestorChain = []) {
    if (!parentElement || !parentRect || depth > MAX_DEPTH) return null;
    const children = Array.from(parentElement.children);
    const currentChain = [...ancestorChain, parentElement];
    for (const child of children) {
      const childHeight = child.offsetHeight;
      const overflowY = window.getComputedStyle(child).overflowY;
      if (overflowY === "auto" || overflowY === "scroll") continue;
      if (parentRect.height > 200 && childHeight > parentRect.height + 20 || parentRect.height <= 200 && childHeight > parentRect.height + 5) {
        return {
          overflowChild: child,
          childHeight,
          parentHeight: parentRect.height,
          suspectAncestor: findHeightAncestor(currentChain)
        };
      }
      const result = checkChildHeightOverflow(child, parentRect, depth + 1, currentChain);
      if (result) return result;
    }
    return null;
  }
  function detectLineHeightOverlap(node) {
    const cs = window.getComputedStyle(node);
    const fontSize = parseFloat(cs.fontSize);
    const lhRaw = cs.lineHeight;
    const lineHeight = lhRaw === "normal" ? fontSize * 1.2 : parseFloat(lhRaw);
    const range = document.createRange();
    range.selectNodeContents(node);
    const rects = Array.from(range.getClientRects()).filter(
      (r) => r.height > 0 && r.width > 0
    );
    const lines = [];
    for (const r of rects) {
      const top = r.top;
      const bottom = top + r.height;
      const hit = lines.find((l) => {
        const overlap = Math.min(l.bottom, bottom) - Math.max(l.top, top);
        const minH = Math.min(l.bottom - l.top, bottom - top);
        return overlap > minH * 0.5;
      });
      if (hit) {
        hit.top = Math.min(hit.top, top);
        hit.bottom = Math.max(hit.bottom, bottom);
      } else {
        lines.push({ top, bottom });
      }
    }
    const lineCount = lines.length;
    const contentHeight = range.getBoundingClientRect().height;
    let overlapping = false;
    if (Number.isFinite(lineHeight) && lineHeight === 0) {
      overlapping = true;
    } else if (lineCount >= 2) {
      const avgLineHeight = contentHeight / lineCount;
      overlapping = avgLineHeight < fontSize * 0.95;
    }
    return { fontSize, lineHeight, lineCount, contentHeight, overlapping };
  }
  function collectLineHeightFallback(sandbox, debug = false) {
    const blockTags = /* @__PURE__ */ new Set(["p", "div", "section", "h1", "h2", "h3", "h4", "h5", "h6", "li", "td", "a"]);
    const items = [];
    sandbox.querySelectorAll("*").forEach((node) => {
      const tag = node.tagName.toLowerCase();
      if (!blockTags.has(tag)) return;
      const hasDirectText = Array.from(node.childNodes).some(
        (c) => c.nodeType === Node.TEXT_NODE && c.textContent.trim().length > 0
      );
      if (!hasDirectText) return;
      const text = (node.textContent || "").trim().replace(/\s+/g, " ");
      if (!text.length) return;
      const m = detectLineHeightOverlap(node);
      if (debug) {
        console.log("[DEBUG lineHeight]", tag, {
          fontSize: m.fontSize,
          lineHeight: m.lineHeight,
          lineCount: m.lineCount,
          contentHeight: m.contentHeight,
          avgLineHeight: m.lineCount > 0 ? Number((m.contentHeight / m.lineCount).toFixed(2)) : 0,
          overlapThreshold: Number((m.fontSize * 0.95).toFixed(2)),
          textPreview: text.slice(0, 20),
          overlapping: m.overlapping
        });
      }
      if (m.overlapping) {
        items.push({
          node,
          fontSize: m.fontSize,
          lineHeight: m.lineHeight,
          elementHeight: node.getBoundingClientRect().height,
          estLines: m.lineCount,
          text: text.slice(0, 60)
        });
      }
    });
    return items;
  }
  function findParagraphIndexInSandbox(node) {
    let el = node;
    while (el) {
      if (typeof el.getAttribute === "function") {
        const idx = el.getAttribute("data-blockidx");
        if (idx !== null && idx !== void 0 && idx !== "") {
          const parsed = parseInt(idx, 10);
          if (Number.isFinite(parsed)) return parsed;
        }
      }
      el = el.parentNode;
    }
    return -1;
  }
  function detectLayoutIssues() {
    return __async(this, arguments, function* (invalidNodes = [], htmlString = "", opts = {}) {
      const screenConfigs = opts.screenConfigs || DEFAULT_SCREENS;
      const debug = opts.debugSandbox === true;
      const sandbox = createLayoutSandbox(htmlString, { debugSandbox: opts.debugSandbox });
      yield waitForImagesToLoad(sandbox);
      sandbox.querySelectorAll("img").forEach((img) => {
        var _a;
        if ((img.className || "").includes("ProseMirror-separator")) return;
        if (img.complete && img.naturalWidth > 0) return;
        const dataW = parseFloat(img.getAttribute("data-w"));
        const ratio = parseFloat(img.getAttribute("data-ratio"));
        const inlineWidth = img.style.width;
        const htmlWidthAttr = parseFloat(img.getAttribute("width"));
        let width = null;
        if (inlineWidth) width = parseFloat(inlineWidth);
        if ((!width || width <= 0 || Number.isNaN(width)) && Number.isFinite(dataW) && dataW > 0) width = dataW;
        if ((!width || width <= 0 || Number.isNaN(width)) && Number.isFinite(htmlWidthAttr) && htmlWidthAttr > 0) width = htmlWidthAttr;
        if (debug) console.log("[DEBUG img fallback]", { inlineWidth, dataW, ratio, htmlWidthAttr, parsedWidth: width, src: (_a = img.src) == null ? void 0 : _a.substring(0, 80), complete: img.complete, naturalWidth: img.naturalWidth });
        if (width && width > 0 && Number.isFinite(width)) {
          img.style.width = width + "px";
          if (debug) console.log("[DEBUG img fallback] \u2192 \u8BBE\u7F6E width:", width + "px");
          if (ratio && ratio > 0 && Number.isFinite(ratio)) img.style.height = width * ratio + "px";
        } else {
          img.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'%3E%3C/svg%3E";
        }
      });
      try {
        const allScreenFindings = {};
        const caretColorNodes = invalidNodes.filter((n) => n.property === "caret-color");
        const opacityNodes = invalidNodes.filter((n) => n.property === "opacity");
        const textAlignNodes = invalidNodes.filter((n) => n.property === "text-align");
        const animateBeginNodes = invalidNodes.filter((n) => n.property === "animate-begin");
        const preNodes = invalidNodes.filter((n) => n.property === "pre");
        const heightZeroNodes = invalidNodes.filter((n) => n.property === "height");
        Object.assign(sandbox.style, screenConfigs[0].style);
        yield new Promise((r) => setTimeout(r, 100));
        const parentRect = sandbox.getBoundingClientRect();
        const overflowResult = checkChildHeightOverflow(sandbox, parentRect);
        let heightIssues = [];
        if (overflowResult) {
          heightIssues.push({
            violateRules: propertyRules["height-nodisplay"],
            outerHTML: overflowResult.suspectAncestor ? getShellHTML(overflowResult.suspectAncestor) : "",
            childHeight: overflowResult.childHeight,
            parentHeight: overflowResult.parentHeight
          });
        }
        const fallbackItems = collectLineHeightFallback(sandbox, debug);
        for (const config of screenConfigs) {
          Object.assign(sandbox.style, config.style);
          yield new Promise((r) => setTimeout(r, 100));
          const pRect = sandbox.getBoundingClientRect();
          const widthNodes = invalidNodes.filter((n) => n.property === "width");
          const lineHeightNodes = invalidNodes.filter((n) => n.property === "line-height");
          widthNodes.forEach((nodeInfo) => {
            const violationId = nodeInfo.violationId;
            if (!violationId) return;
            const cloned = sandbox.querySelector(`[data-violation-id="${violationId}"]`);
            if (!cloned) return;
            const rect = cloned.getBoundingClientRect();
            const computedWidth = Math.round(parseFloat(rect.width));
            const leftDistance = rect.left - pRect.left;
            const rightDistance = pRect.right - rect.right;
            const horizontalCenterDiff = Math.abs(leftDistance - rightDistance);
            const isHorizontallyCentered = horizontalCenterDiff <= 1;
            const isNotRendered = rect.width === 0 && rect.height === 0;
            const isOverflowing = !isNotRendered && (rect.left < pRect.left - 1 || rect.right > pRect.right + 1) && !isHorizontallyCentered;
            const finding = {
              violationId,
              node: nodeInfo.node,
              property: "width",
              screenWidth: config.width,
              widthRatio: computedWidth / config.width,
              computedWidth: Number.isFinite(computedWidth) ? computedWidth : 0,
              isHeightZero: rect.height < 1,
              isOverflowing,
              isHorizontallyCentered,
              overflowOnly: nodeInfo.overflowOnly || false
            };
            if (!allScreenFindings[violationId]) allScreenFindings[violationId] = { width: [], "line-height": [] };
            allScreenFindings[violationId].width.push(finding);
          });
          lineHeightNodes.forEach((nodeInfo) => {
            const violationId = nodeInfo.violationId;
            if (!violationId) return;
            const cloned = sandbox.querySelector(`[data-violation-id="${violationId}"]`);
            if (!cloned) return;
            const m = detectLineHeightOverlap(cloned);
            const finding = { node: nodeInfo.node, violationId, property: "line-height", isOverlapping: m.overlapping };
            if (!allScreenFindings[violationId]) allScreenFindings[violationId] = { width: [], "line-height": [] };
            allScreenFindings[violationId]["line-height"].push(finding);
          });
          preNodes.forEach((nodeInfo) => {
            const violationId = nodeInfo.violationId;
            if (!violationId) return;
            const cloned = sandbox.querySelector(`[data-violation-id="${violationId}"]`);
            if (!cloned) return;
            const overflowX = getComputedStyle(cloned).overflowX;
            const canScrollX = overflowX === "auto" || overflowX === "scroll";
            const isOverflowing = cloned.scrollWidth > cloned.clientWidth + 1 && !canScrollX;
            if (!allScreenFindings[violationId]) allScreenFindings[violationId] = { width: [], "line-height": [] };
            if (!allScreenFindings[violationId].pre) allScreenFindings[violationId].pre = [];
            const finding = { violationId, isOverflowing, screenWidth: config.width };
            allScreenFindings[violationId].pre.push(finding);
          });
        }
        const optimizedIssues = {};
        Object.entries(allScreenFindings).forEach(([violationId, findings]) => {
          if (findings.width && findings.width.length > 0) {
            if (debug) {
              console.log(`[DEBUG screenFindings] violationId=${violationId}`, findings.width.map((f) => ({
                screenWidth: f.screenWidth,
                computedWidth: f.computedWidth,
                widthRatio: f.widthRatio.toFixed(3),
                isHorizontallyCentered: f.isHorizontallyCentered,
                isOverflowing: f.isOverflowing,
                isHeightZero: f.isHeightZero,
                overflowOnly: f.overflowOnly
              })));
            }
            const { isValid, rules } = hasWidthVariance(findings.width, 10, 0.2, debug);
            if (!isValid) {
              const paragraphIndex = violationId.split("-")[1];
              const itemViolateRulesDesc = WIDTH_DETAIL_RULES[rules] || propertyRules["width"];
              if (!optimizedIssues.width) optimizedIssues.width = { violateRules: propertyRules["width"], items: [] };
              optimizedIssues.width.items.push({
                violationId,
                screenFindings: findings.width,
                rules,
                paragraphIndex,
                outerHTML: getCleanOuterHTML(findings.width[0].node),
                violateRules: itemViolateRulesDesc
              });
            }
          }
          if (findings["line-height"].length > 0) {
            const { isValid } = hasLineHeightOverlapping(findings["line-height"]);
            if (!isValid) {
              const paragraphIndex = violationId.split("-")[1];
              if (!optimizedIssues["line-height"]) optimizedIssues["line-height"] = { violateRules: propertyRules["line-height-overlapping"], items: [] };
              optimizedIssues["line-height"].items.push({
                violationId,
                screenFindings: findings["line-height"],
                paragraphIndex,
                outerHTML: getCleanOuterHTML(findings["line-height"][0].node)
              });
            }
          }
        });
        if (heightIssues.length > 0) {
          optimizedIssues["height-nodisplay"] = { violateRules: propertyRules["height-nodisplay"], items: heightIssues };
        }
        if (heightZeroNodes.length > 0) optimizedIssues.height = { violateRules: propertyRules["height"], items: heightZeroNodes };
        if (caretColorNodes.length > 0) optimizedIssues["caret-color"] = { violateRules: propertyRules["caret-color"], items: caretColorNodes };
        if (opacityNodes.length > 0) optimizedIssues.opacity = { violateRules: propertyRules["opacity"], items: opacityNodes };
        if (animateBeginNodes.length > 0) optimizedIssues["animate-begin"] = { violateRules: propertyRules["animate-begin"], items: animateBeginNodes };
        if (textAlignNodes.length > 0) optimizedIssues["text-align"] = { violateRules: propertyRules["text-align"], items: textAlignNodes };
        if (preNodes.length > 0) {
          const preOverflowItems = [];
          preNodes.forEach((preNode) => {
            const violationId = preNode.violationId;
            if (!violationId) return;
            const findings = allScreenFindings[violationId];
            if (!findings || !findings.pre || !findings.pre.length) return;
            if (findings.pre.some((f) => f.isOverflowing)) {
              preOverflowItems.push({ violationId, paragraphIndex: preNode.paragraphIndex, outerHTML: getCleanOuterHTML(preNode.node) });
            }
          });
          if (preOverflowItems.length > 0) optimizedIssues["pre"] = { violateRules: propertyRules["pre"], items: preOverflowItems };
        }
        if (fallbackItems.length > 0) {
          let localCounter = 0;
          if (!optimizedIssues["line-height"]) optimizedIssues["line-height"] = { violateRules: propertyRules["line-height-overlapping"], items: [] };
          fallbackItems.forEach((it) => {
            const paragraphIndex = findParagraphIndexInSandbox(it.node);
            const safePIdx = paragraphIndex >= 0 ? paragraphIndex : -1;
            let violationId = null;
            const node = it.node;
            if (node && typeof node.getAttribute === "function" && typeof node.setAttribute === "function") {
              const existing = node.getAttribute("data-violation-id");
              if (existing) {
                violationId = existing;
              } else {
                violationId = `violation-${safePIdx}-${localCounter++}-${Date.now()}`;
                node.setAttribute("data-violation-id", violationId);
              }
            }
            optimizedIssues["line-height"].items.push({
              violationId,
              paragraphIndex: safePIdx,
              outerHTML: getCleanOuterHTML(it.node),
              rules: it.lineHeight === 0 ? "\u7EE7\u627F\u7684 line-height: 0 \u5BFC\u81F4\u6587\u5B57\u53E0\u5B57\uFF08\u515C\u5E95\u68C0\u6D4B\uFF09" : "\u884C\u9AD8\u5C0F\u4E8E\u5B57\u4F53\u5927\u5C0F\uFF0C\u4E14\u5B58\u5728\u591A\u884C\u6587\u672C\uFF0C\u53EF\u80FD\u5BFC\u81F4\u6587\u5B57\u91CD\u53E0\uFF08\u5B9E\u6D4B\uFF09"
            });
          });
        }
        if (debug) {
          const summary = {};
          Object.entries(optimizedIssues).forEach(([key, entry]) => {
            var _a;
            summary[key] = {
              violateRules: entry.violateRules,
              count: ((_a = entry.items) == null ? void 0 : _a.length) || 0,
              items: (entry.items || []).map((it) => {
                var _a2;
                return {
                  violationId: it.violationId,
                  rules: it.rules,
                  paragraphIndex: it.paragraphIndex,
                  outerHTML: (_a2 = it.outerHTML) == null ? void 0 : _a2.substring(0, 120)
                };
              })
            };
          });
          console.log("[DEBUG detectLayoutIssues] \u6700\u7EC8\u7ED3\u679C:", JSON.stringify(summary, null, 2));
        }
        return optimizedIssues;
      } finally {
        removeLayoutSandbox(sandbox);
      }
    });
  }

  // engine/rules/helpers.ts
  function getInlineStyleValue(node, propName) {
    if (!node) return null;
    const styleStr = node.getAttribute("style");
    if (!styleStr) return null;
    const regex = new RegExp("(^|;)\\s*" + propName + "\\s*:\\s*([^;]+)", "i");
    const match = styleStr.match(regex);
    return match ? match[2].trim() : null;
  }
  function isTransparentRgba(value) {
    if (!value) return false;
    return /rgba\(\s*0\s*,\s*0\s*,\s*0\s*,\s*0\s*\)/i.test(value.replace(/\s+/g, ""));
  }

  // engine/rules/font-family.ts
  var normalizeFontFamily = (fontStr) => fontStr.replace(/["']/g, "").replace(/\s+/g, " ").trim();
  var allowedFontFamily = normalizeFontFamily('"mp-quote", PingFang SC, system-ui, -apple-system');

  // engine/rules/opacity.ts
  function checkOpacityViolation(n, paragraphIndex, propertyMaps, tag, ctx) {
    if (tag !== "img") return null;
    const op = ctx.getInlineStyleValue(n, "opacity");
    const s = n.getAttribute("style") || "";
    if (op !== null && (/^0(?:\.0+)?$/.test(op) || parseFloat(op) === 0) || /opacity\s*:\s*0\b/i.test(s)) {
      const item = {
        paragraphIndex,
        node: n,
        property: "opacity",
        violationId: ctx.ensureViolationId(n, paragraphIndex),
        outerHTML: ctx.getCleanOuterHTML(n),
        value: op !== null ? op : "0 (from style attribute)"
      };
      propertyMaps["opacity"].set(paragraphIndex, item);
      return item;
    }
    return null;
  }

  // engine/rules/caret-color.ts
  function checkCaretColorViolation(n, paragraphIndex, propertyMaps, ctx) {
    const caret = ctx.getInlineStyleValue(n, "caret-color");
    if (caret && ctx.isTransparentRgba(caret)) {
      const item = {
        paragraphIndex,
        node: n,
        property: "caret-color",
        violationId: ctx.ensureViolationId(n, paragraphIndex),
        outerHTML: ctx.getCleanOuterHTML(n)
      };
      if (!ctx.isEmptyParagraph(n)) propertyMaps["caret-color"].set(paragraphIndex, item);
      return item;
    }
    return null;
  }

  // engine/rules/line-height.ts
  function checkLineHeightViolation(n, paragraphIndex, propertyMaps, tag, ctx) {
    if (tag === "svg") return null;
    const textContent = n.textContent ? n.textContent.replace(/​/g, "").replace(/ /g, "").replace(/\s+/g, "") : null;
    const lh = ctx.getInlineStyleValue(n, "line-height");
    if (lh !== null && /^0(px)?$/i.test(lh.trim())) {
      if (!textContent) return null;
    }
    if (textContent) {
      const item = {
        paragraphIndex,
        node: n,
        property: "line-height",
        violationId: ctx.ensureViolationId(n, paragraphIndex),
        outerHTML: ctx.getCleanOuterHTML(n)
      };
      propertyMaps["line-height"].set(paragraphIndex, item);
      return item;
    }
    return null;
  }

  // engine/rules/width.ts
  function checkWidthViolation(n, paragraphIndex, propertyMaps, tag, ctx) {
    if (n.closest && n.closest("[data-ignore-width]")) return null;
    if (!n.closest && n.hasAttribute && n.hasAttribute("data-ignore-width")) return null;
    if (tag === "img" && !n.classList.contains("ProseMirror-separator")) {
      const item = {
        paragraphIndex,
        node: n,
        property: "width",
        violationId: ctx.ensureViolationId(n, paragraphIndex),
        outerHTML: ctx.getCleanOuterHTML(n)
      };
      propertyMaps["width"].set(paragraphIndex, item);
      return item;
    }
    const w = ctx.getInlineStyleValue(n, "width");
    if (tag === "table") {
      const thead = n.querySelector("thead");
      if (thead) {
        thead.querySelectorAll("th").forEach((th, thIndex) => {
          const item = {
            paragraphIndex,
            node: th,
            property: "width",
            rule: ctx.propertyRules["width"],
            violationId: ctx.ensureViolationId(th, paragraphIndex),
            thIndex
          };
          propertyMaps["width"].set(`${paragraphIndex}_th${thIndex}`, item);
        });
      }
      return null;
    }
    if (tag !== "img" && tag !== "svg" && w !== null && w !== "" && !/auto|100%/i.test(w)) {
      const item = {
        paragraphIndex,
        node: n,
        property: "width",
        value: w,
        rule: ctx.propertyRules["width"],
        violationId: ctx.ensureViolationId(n, paragraphIndex),
        outerHTML: ctx.getCleanOuterHTML(n)
      };
      propertyMaps["width"].set(paragraphIndex, item);
      return item;
    }
    return null;
  }

  // engine/rules/text-align.ts
  var LOGICAL_ALIGN = /^(start|end)$/i;
  function resolveSide(value, rtl) {
    const v = value.trim().toLowerCase();
    if (v === "start") return rtl ? "right" : "left";
    if (v === "end") return rtl ? "left" : "right";
    return v;
  }
  function isRtlDirection(value) {
    return !!value && /^rtl$/i.test(value.trim());
  }
  function checkTextAlignViolation(n, paragraphIndex, propertyMaps, ctx) {
    const ta = ctx.getInlineStyleValue(n, "text-align");
    if (!ta || !LOGICAL_ALIGN.test(ta)) return null;
    const nodeRtl = isRtlDirection(ctx.getInlineStyleValue(n, "direction"));
    let rtl = nodeRtl;
    let ancestor = n.parentNode;
    let ancestorTa = null;
    while (ancestor) {
      if (isRtlDirection(ctx.getInlineStyleValue(ancestor, "direction"))) rtl = true;
      const v = ctx.getInlineStyleValue(ancestor, "text-align");
      if (v) {
        ancestorTa = v;
        break;
      }
      ancestor = ancestor.parentNode;
    }
    const nodeSide = resolveSide(ta, nodeRtl);
    const ancestorSide = ancestorTa ? resolveSide(ancestorTa, rtl) : "left";
    const conflict = nodeSide !== ancestorSide && !(nodeSide === "left" && ancestorSide === "justify");
    if (!conflict) return null;
    const item = {
      paragraphIndex,
      node: n,
      property: "text-align",
      value: ta,
      violationId: ctx.ensureViolationId(n, paragraphIndex),
      outerHTML: ctx.getCleanOuterHTML(n)
    };
    propertyMaps["text-align"].set(paragraphIndex, item);
    return item;
  }

  // engine/rules/animate-begin.ts
  function checkAnimateBeginViolation(n, paragraphIndex, propertyMaps, tag, ctx) {
    if (tag !== "animate" && tag !== "animatetransform" && tag !== "animatemotion") return null;
    const beginAttr = n.getAttribute && n.getAttribute("begin");
    if (beginAttr && /\btouchstart\b/i.test(beginAttr) && !/\bclick\b/i.test(beginAttr)) {
      const item = {
        paragraphIndex,
        node: n,
        property: "animate-begin",
        value: beginAttr,
        violationId: ctx.ensureViolationId(n, paragraphIndex),
        outerHTML: ctx.getCleanOuterHTML(n)
      };
      propertyMaps["animate-begin"].set(paragraphIndex, item);
      return item;
    }
    return null;
  }

  // engine/rules/height-zero.ts
  function checkHeightZeroViolation(n, paragraphIndex, propertyMaps, tag, isInsideSvg, isInsideSvgMode, ctx) {
    if (isInsideSvg || isInsideSvgMode) return null;
    const h = ctx.getInlineStyleValue(n, "height");
    if (h !== null && /^0(px)?$/i.test(h.trim())) {
      const textContent = n.textContent ? n.textContent.replace(/​/g, "").replace(/ /g, "").replace(/\s+/g, "") : "";
      if (textContent.length > 0) {
        const violationId = ctx.ensureViolationId(n, paragraphIndex);
        const item = {
          paragraphIndex,
          node: n,
          property: "height",
          value: h,
          violationId,
          outerHTML: ctx.getCleanOuterHTML(n)
        };
        propertyMaps["height"].set(violationId, item);
        return item;
      }
    }
    return null;
  }

  // engine/rules/pre.ts
  function checkPreViolation(n, paragraphIndex, propertyMaps, ctx) {
    const textContent = n.textContent ? n.textContent.replace(/​|\s/g, "") : "";
    if (textContent.length === 0) return null;
    const violationId = ctx.ensureViolationId(n, paragraphIndex);
    const item = {
      paragraphIndex,
      node: n,
      property: "pre",
      violationId,
      outerHTML: ctx.getCleanOuterHTML(n)
    };
    propertyMaps["pre"].set(paragraphIndex, item);
    return item;
  }

  // engine/collect.ts
  var commentRegex = /<!--[\s\S]*?-->/g;
  var quickRegex = /\b(?:font-family|caret-color|opacity|line-height|text-align|width|height|animate(?:Transform|Motion)?)\b|<pre[\s>]/i;
  function toArray(maybeList) {
    if (!maybeList) return [];
    if (Array.isArray(maybeList)) return maybeList;
    try {
      return Array.prototype.slice.call(maybeList);
    } catch (e) {
      return [];
    }
  }
  function makeContext() {
    let counter = 0;
    const ensureViolationId = (node, paragraphIndex) => {
      if (!node || typeof node.getAttribute !== "function" || typeof node.setAttribute !== "function") return null;
      const existing = node.getAttribute("data-violation-id");
      if (existing) return existing;
      const id = `violation-${paragraphIndex}-${counter++}-${Date.now()}`;
      node.setAttribute("data-violation-id", id);
      return id;
    };
    return { getInlineStyleValue, isTransparentRgba, isEmptyParagraph, getCleanOuterHTML, propertyRules, ensureViolationId };
  }
  function collectViolationsInParagraph(paragraphNode, paragraphIndex) {
    const found = [];
    if (!paragraphNode) return found;
    if (isEmptyParagraph(paragraphNode)) return found;
    const ctx = makeContext();
    const propertyMaps = {
      "line-height": /* @__PURE__ */ new Map(),
      "width": /* @__PURE__ */ new Map(),
      "height": /* @__PURE__ */ new Map(),
      "caret-color": /* @__PURE__ */ new Map(),
      "opacity": /* @__PURE__ */ new Map(),
      "text-align": /* @__PURE__ */ new Map(),
      "animate-begin": /* @__PURE__ */ new Map(),
      "pre": /* @__PURE__ */ new Map()
    };
    if (!(paragraphNode.hasAttribute && paragraphNode.hasAttribute("data-ignore-width"))) {
      const paraViolationId = ctx.ensureViolationId(paragraphNode, paragraphIndex);
      propertyMaps["width"].set(`${paragraphIndex}_para`, {
        paragraphIndex,
        node: paragraphNode,
        property: "width",
        violationId: paraViolationId,
        outerHTML: paragraphNode.outerHTML,
        overflowOnly: true
      });
    }
    const q = [{ node: paragraphNode, isInsideSvg: false, isInsideSvgMode: false }];
    while (q.length) {
      const { node: n, isInsideSvg, isInsideSvgMode } = q.shift();
      const tag = n.tagName && typeof n.tagName === "string" ? n.tagName.toLowerCase() : "";
      n.setAttribute("data-blockidx", String(paragraphIndex));
      const currentInsideSvg = isInsideSvg || tag === "svg";
      const currentInsideSvgMode = isInsideSvgMode || n.getAttribute && n.getAttribute("data-mode") === "svg";
      const opacity = checkOpacityViolation(n, paragraphIndex, propertyMaps, tag, ctx);
      if (opacity) found.push(opacity);
      const caretColor = checkCaretColorViolation(n, paragraphIndex, propertyMaps, ctx);
      if (caretColor) found.push(caretColor);
      const lineHeight = checkLineHeightViolation(n, paragraphIndex, propertyMaps, tag, ctx);
      if (lineHeight) found.push(lineHeight);
      const width = checkWidthViolation(n, paragraphIndex, propertyMaps, tag, ctx);
      if (width) found.push(width);
      const textAlign = checkTextAlignViolation(n, paragraphIndex, propertyMaps, ctx);
      if (textAlign) found.push(textAlign);
      const animateBegin = checkAnimateBeginViolation(n, paragraphIndex, propertyMaps, tag, ctx);
      if (animateBegin) found.push(animateBegin);
      const heightZero = checkHeightZeroViolation(n, paragraphIndex, propertyMaps, tag, currentInsideSvg, currentInsideSvgMode, ctx);
      if (heightZero) found.push(heightZero);
      if (tag === "pre") {
        const pre = checkPreViolation(n, paragraphIndex, propertyMaps, ctx);
        if (pre) found.push(pre);
      }
      const children = toArray(n.children || n.childNodes);
      for (let i = 0; i < children.length; i++) {
        q.push({ node: children[i], isInsideSvg: currentInsideSvg, isInsideSvgMode: currentInsideSvgMode });
      }
    }
    const allResults = [];
    for (const map of Object.values(propertyMaps)) allResults.push(...Array.from(map.values()));
    return allResults;
  }
  function stampParagraphSubtree(paragraphNode, paragraphIndex) {
    if (!paragraphNode || typeof paragraphNode.setAttribute !== "function") return;
    const q = [paragraphNode];
    while (q.length) {
      const n = q.shift();
      if (n && typeof n.setAttribute === "function") {
        n.setAttribute("data-blockidx", String(paragraphIndex));
      }
      const children = toArray(n.children || n.childNodes);
      for (let i = 0; i < children.length; i++) q.push(children[i]);
    }
  }
  function getInvalidNodes(paragraphList) {
    const invalid = [];
    for (let i = 0; i < paragraphList.length; i++) {
      const pNode = paragraphList[i];
      if (!pNode || typeof pNode.parentNode === "undefined") continue;
      let anc = pNode.parentNode;
      while (anc && typeof anc.getAttribute === "function" && typeof anc.setAttribute === "function") {
        if (anc.getAttribute("data-blockidx") !== null) break;
        anc.setAttribute("data-blockidx", String(i));
        anc = anc.parentNode;
      }
    }
    paragraphList.forEach((pNode, idx) => {
      if (!pNode) return;
      stampParagraphSubtree(pNode, idx);
      let htmlStr = "";
      if (typeof pNode.outerHTML === "string") {
        htmlStr = pNode.outerHTML.replace(commentRegex, "");
      } else if (typeof pNode.innerHTML === "string") {
        htmlStr = `<root>${pNode.innerHTML}</root>`.replace(commentRegex, "");
      } else if (pNode.html) {
        htmlStr = String(pNode.html).replace(commentRegex, "");
      }
      if (htmlStr && !quickRegex.test(htmlStr)) return;
      const founds = collectViolationsInParagraph(pNode, idx);
      for (let j = 0; j < founds.length; j++) invalid.push(founds[j]);
    });
    return { isValid: invalid.length === 0, invalidNodes: invalid };
  }

  // engine/fix/pre.ts
  function hasVisibleText(el) {
    const text = el.textContent ? el.textContent.replace(/​|\s/g, "") : "";
    return text.length > 0;
  }
  function isScrollableX(style) {
    const overflowX = (style.overflowX || "").toLowerCase();
    if (overflowX === "auto" || overflowX === "scroll") return true;
    const overflow = (style.overflow || "").toLowerCase();
    return overflow === "auto" || overflow === "scroll";
  }
  function isWhiteSpaceWrapping(style) {
    const ws = (style.whiteSpace || "").toLowerCase();
    return ws === "pre-wrap" || ws === "break-spaces";
  }
  function looksLikeCodeBlock(el) {
    return !!el.querySelector("code");
  }
  function fixOnePre(pre, doc) {
    if (!hasVisibleText(pre)) return null;
    if (looksLikeCodeBlock(pre)) return null;
    const style = pre.style;
    if (style && (isScrollableX(style) || isWhiteSpaceWrapping(style))) return null;
    const p = doc.createElement("p");
    for (const attr of Array.from(pre.attributes)) {
      if (attr.name.toLowerCase() === "style") continue;
      p.setAttribute(attr.name, attr.value);
    }
    const styleText = pre.getAttribute("style");
    if (styleText) {
      const kept = styleText.split(";").map((s) => s.trim()).filter(Boolean).filter((s) => !/^white-space\s*:/i.test(s));
      if (kept.length > 0) p.setAttribute("style", `${kept.join("; ")};`);
    }
    while (pre.firstChild) p.appendChild(pre.firstChild);
    pre.replaceWith(p);
    return p;
  }
  function fixPreViolations(root, opts = {}) {
    var _a, _b;
    const report = { fixedCount: 0, skippedCount: 0, items: [] };
    if (!root || typeof root.querySelectorAll !== "function") return report;
    const getCleanOuterHTML2 = (_a = opts.getCleanOuterHTML) != null ? _a : (el) => el.outerHTML;
    const doc = (_b = root.ownerDocument) != null ? _b : root;
    const pres = root.tagName && root.tagName.toLowerCase() === "pre" ? [root, ...Array.from(root.querySelectorAll("pre"))] : Array.from(root.querySelectorAll("pre"));
    for (const pre of pres) {
      const before = getCleanOuterHTML2(pre);
      const fixed = fixOnePre(pre, doc);
      if (fixed) {
        report.fixedCount += 1;
        report.items.push({ before, after: getCleanOuterHTML2(fixed) });
      } else {
        report.skippedCount += 1;
      }
    }
    return report;
  }

  // engine/index.ts
  function resolveParagraphIndex(node, paragraphList) {
    let el = node;
    while (el) {
      if (typeof el.getAttribute === "function") {
        const editorIdx = el.getAttribute("data-para-index");
        if (editorIdx !== null && editorIdx !== "") {
          const n = parseInt(editorIdx, 10);
          if (Number.isFinite(n)) return n;
        }
      }
      el = el.parentNode;
    }
    el = node;
    while (el) {
      if (typeof el.getAttribute === "function") {
        const idx = el.getAttribute("data-blockidx");
        if (idx !== null && idx !== void 0 && idx !== "") {
          const i = parseInt(idx, 10);
          const p = paragraphList[i];
          if (p && typeof p.contains === "function" && p.contains(node)) return i;
        }
      }
      el = el.parentNode;
    }
    return paragraphList.findIndex((p) => p && p.contains && p.contains(node));
  }
  function verifyArticleStructure(_0) {
    return __async(this, arguments, function* (articleBody, opts = {}) {
      const nodes = articleBody.querySelectorAll("*");
      const doc = typeof document !== "undefined" ? document : null;
      const detached = doc && doc.body && !articleBody.parentNode;
      if (detached) doc.body.appendChild(articleBody);
      import_mp_darkmode.default.reset(nodes);
      import_mp_darkmode.default.run(nodes, {
        mode: "dark",
        defaultDarkTextColor: "#989898",
        whitelist: { attribute: ["data-no-dark"] },
        needJudgeFirstPage: false,
        noEmit: true
      });
      const darkmodeResult = import_mp_darkmode.default.validate(articleBody, { minContrast: 1.5 });
      if (detached) doc.body.removeChild(articleBody);
      const paragraphList = paragraph_default(articleBody, {
        isMarkNode(node) {
          return domUtils.isMarkNode(node);
        },
        getNestedStructure: opts.getNestedStructure,
        ignoreFlexChildren: opts.ignoreFlexChildren,
        ignoreNotWriteableChildren: opts.ignoreNotWriteableChildren,
        getSpan: opts.getSpan
      });
      const nestedNodes = deleteNestNode({ root: articleBody, isTest: true }) || [];
      const invalidNodesResult = getInvalidNodes(paragraphList);
      const fullHtmlString = articleBody && articleBody.outerHTML ? articleBody.outerHTML : articleBody && articleBody.innerHTML ? `<section>${articleBody.innerHTML}</section>` : "";
      const layoutIssues = yield detectLayoutIssues(
        invalidNodesResult.invalidNodes,
        fullHtmlString,
        opts.layoutDetectOptions
      );
      if (nestedNodes.length > 0) {
        const byPara = /* @__PURE__ */ new Map();
        nestedNodes.forEach((item) => {
          const paragraphIndex = resolveParagraphIndex(item, paragraphList);
          const outerHTML = item.outerHTML || "";
          const key = paragraphIndex !== void 0 && paragraphIndex !== -1 ? `p_${paragraphIndex}` : item;
          const exist = byPara.get(key);
          if (!exist || (exist.outerHTML || "").length < outerHTML.length) {
            byPara.set(key, { paragraphIndex, outerHTML });
          }
        });
        layoutIssues.nestNodes = { violateRules: propertyRules["nest-level"], items: Array.from(byPara.values()) };
      }
      if (darkmodeResult.length > 0) {
        const byKey = {};
        darkmodeResult.forEach((item) => {
          if (!item || !item.key) return;
          if (!byKey[item.key]) byKey[item.key] = { violateRules: item.violateRules || "", items: [] };
          byKey[item.key].items.push({
            outerHTML: item.outerHTML || (item.dom ? item.dom.outerHTML : ""),
            // 用违规 dom 节点反查真实段号（mp-darkmode 不返回段落信息，旧逻辑
            // `|| 0` 把所有 item 兜底成第 1 段，编辑器「定位」按钮全部跳错）。
            // dom 已在原始容器上，data-blockidx 由 getInvalidNodes 盖章，可反查。
            // 找不到时返回 -1（诚实未知），不要假装成第 1 段。
            paragraphIndex: resolveParagraphIndex(item.dom, paragraphList)
          });
        });
        Object.assign(layoutIssues, byKey);
      }
      const filteredInfo = {};
      for (const [property, issueGroup] of Object.entries(layoutIssues)) {
        filteredInfo[property] = {
          violateRules: issueGroup.violateRules,
          items: issueGroup.items.map((item) => {
            const filtered = { paragraphIndex: item.paragraphIndex, outerHTML: item.outerHTML };
            if (item.rules) filtered.rules = item.rules;
            if (item.thIndex !== void 0) filtered.thIndex = item.thIndex;
            return filtered;
          })
        };
      }
      const hasInValidData = Object.values(filteredInfo).some((g) => g.items && g.items.length > 0);
      return hasInValidData ? { isValid: false, inValidInfo: filteredInfo } : { isValid: true, inValidInfo: {} };
    });
  }
  return __toCommonJS(engine_exports);
})();
